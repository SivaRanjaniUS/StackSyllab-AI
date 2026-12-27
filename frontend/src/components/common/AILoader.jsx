import './AILoader.css';

function AILoader({
  title = 'Preparing your personalized lesson',
  message = 'Creating content tailored to your learning preferences.',
}) {
  return (
    <div className="ai-loader" role="status">
      <div className="ai-orb" aria-hidden="true">
        <span>✦</span>
      </div>

      <h3>{title}</h3>

      <p>{message}</p>
    </div>
  );
}

export default AILoader;