import LoginForm from "./LoginForm";
export default function LoginPage() {
    return (<main style={{ maxWidth: "24rem", margin: "6rem auto", padding: "0 1rem" }}>
      <h1>Donation Admin</h1>
      <div className="card"><LoginForm /></div>
    </main>);
}
