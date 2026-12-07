const Toast = ({ message }) => {
  return (
    <div className="toast" role="status" aria-live="polite" hidden={!message}>
      {message}
    </div>
  );
};

export default Toast;
