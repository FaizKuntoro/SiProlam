export default function Home(){
  return (
    <div style={{padding:24}}>
      <h1>Welcome</h1>
      <p>This frontend talks to your Django API.</p>
      <ul>
        <li>Check <strong>Todos</strong> to see data from the database (GET /api/todos/).</li>
        <li>Open <strong>Gold</strong> to fetch the latest gold price and optionally save it (GET/POST).</li>
      </ul>
    </div>
  );
}
