export default function ErrorMessage({ message }) {
  return message && <p role="alert" className="login-message show error">{message}</p>;
}
