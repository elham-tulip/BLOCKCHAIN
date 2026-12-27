import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="container-site py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="section-heading mt-3">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-sm text-charcoal-muted">
        The page you requested does not exist. Use the links below to return to Give2Learn.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link to="/" className="btn-primary">
          Return Home
        </Link>
        <Link to="/campaigns" className="btn-secondary">
          Explore Campaigns
        </Link>
      </div>
    </div>
  );
}
