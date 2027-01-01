import Icon from './Icon.jsx';

// Right above an answer that cannot be typed in: why, and what to do. Without it a locked box looks broken.
export default function Locked({ reason, onRetry }) {
  return (
    <p className="notice notice-box locked" role="status">
      <Icon name="lock" size={16} />
      {reason === 'left' ? <span><b>You cannot write here.</b> This homework was stopped because of leaving the page. Talk to your teacher: they can open it again.</span>
        : reason === 'handed-in' ? <span><b>You cannot write here.</b> This homework is handed in. Ask your teacher to open it again if you need to change something.</span>
          : !onRetry ? <span><b>You already answered this question.</b></span>
          : <span><b>You already answered this question.</b> To write a new answer, press <button type="button" className="link" onClick={onRetry}>Try again</button>.</span>}
    </p>
  );
}
