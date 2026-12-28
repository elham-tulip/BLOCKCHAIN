import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SEPOLIA_CHAIN_ID,
  SEPOLIA_CHAIN_ID_HEX,
  buildSepoliaAddParams,
  getEtherscanAddressUrl,
  getEtherscanTxUrl,
  isSepoliaChain,
  isValidEthereumAddress,
} from '../src/lib/blockchain/config.ts';
import {
  formatEthAmount,
  parseBlockchainError,
  validateDonationAmountEth,
} from '../src/lib/blockchain/give2learnService.ts';

describe('Blockchain config helpers', () => {
  it('defaults to Ethereum Sepolia chain ID 11155111', () => {
    assert.equal(SEPOLIA_CHAIN_ID, 11155111);
    assert.equal(SEPOLIA_CHAIN_ID_HEX, '0xaa36a7');
    assert.equal(isSepoliaChain(11155111), true);
    assert.equal(isSepoliaChain(1), false);
    assert.equal(isSepoliaChain(null), false);
  });

  it('builds valid wallet_addEthereumChain params for Sepolia', () => {
    const params = buildSepoliaAddParams();
    assert.equal(params.chainId, '0xaa36a7');
    assert.equal(params.nativeCurrency.symbol, 'ETH');
    assert.equal(params.nativeCurrency.decimals, 18);
  });

  it('validates Ethereum addresses strictly', () => {
    assert.equal(isValidEthereumAddress('0x1234567890abcdef1234567890abcdef12345678'), true);
    assert.equal(isValidEthereumAddress('0x1234'), false);
    assert.equal(isValidEthereumAddress(''), false);
    assert.equal(isValidEthereumAddress(null), false);
  });

  it('builds Sepolia Etherscan links safely', () => {
    assert.equal(
      getEtherscanTxUrl('0xabc', 'https://sepolia.etherscan.io/'),
      'https://sepolia.etherscan.io/tx/0xabc',
    );
    assert.equal(
      getEtherscanAddressUrl('0xdef', 'https://sepolia.etherscan.io'),
      'https://sepolia.etherscan.io/address/0xdef',
    );
  });
});

describe('Donation validation & formatting helpers', () => {
  it('accepts positive ETH values up to 18 decimals', () => {
    const result = validateDonationAmountEth('0.05');
    assert.equal(result.valid, true);
    assert.equal(result.wei, 50_000_000_000_000_000n);
    assert.equal(result.error, null);
  });

  it('rejects empty, zero, negative, or non-numeric amounts', () => {
    assert.equal(validateDonationAmountEth('').valid, false);
    assert.equal(validateDonationAmountEth('0').valid, false);
    assert.equal(validateDonationAmountEth('-0.1').valid, false);
    assert.equal(validateDonationAmountEth('abc').valid, false);
    assert.equal(validateDonationAmountEth('0.1234567890123456789').valid, false);
  });

  it('formats Wei into fixed-precision ETH strings', () => {
    assert.equal(formatEthAmount(250_000_000_000_000_000n, 4), '0.2500');
    assert.equal(formatEthAmount(0n, 4), '0.0000');
  });
});

describe('Error mapping helper', () => {
  it('maps MetaMask user rejection to a clear message', () => {
    assert.match(parseBlockchainError({ code: 4001 }), /rejected in MetaMask/i);
    assert.match(parseBlockchainError({ code: 'ACTION_REJECTED' }), /rejected in MetaMask/i);
  });

  it('maps insufficient funds and custom contract errors', () => {
    assert.match(parseBlockchainError({ code: 'INSUFFICIENT_FUNDS' }), /Insufficient Sepolia ETH/i);
    assert.match(
      parseBlockchainError({ code: 'CALL_EXCEPTION', reason: 'InvalidCampaignStatus' }),
      /not currently approved/i,
    );
    assert.match(
      parseBlockchainError({ code: 'CALL_EXCEPTION', reason: 'EnforcedPause' }),
      /temporarily paused/i,
    );
  });
});
