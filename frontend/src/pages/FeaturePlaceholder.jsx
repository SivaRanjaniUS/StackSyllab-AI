import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

import Card from '../components/ui/Card';

import './FeaturePlaceholder.css';

function FeaturePlaceholder({
  title,
  description,
  icon: Icon,
}) {
  return (
    <div className="feature-page">

      <header className="feature-heading">
        <span className="eyebrow">
          YOUR LEARNING WORKSPACE
        </span>

        <h1>{title}</h1>
        <p>{description}</p>
      </header>

      <Card className="feature-placeholder">

        <div className="feature-placeholder-icon">
          <Icon size={42} strokeWidth={1.5} />
        </div>

        <h2>Coming together</h2>

        <p>
          This feature is currently under development.
        </p>

        <Link
          to="/dashboard"
          className="dashboard-text-link"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

      </Card>

    </div>
  );
}

export default FeaturePlaceholder;