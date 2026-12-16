require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.urlencoded({ extended: true }));

let db;

async function connectWithRetry(retries = 10, delay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
      });
      console.log('Database connected.');
      return;
    } catch (err) {
      console.log(`DB connection attempt ${i + 1} failed. Retrying in ${delay / 1000}s...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('Could not connect to database after multiple retries.');
}

async function initDB() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS citizen_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      citizen_name VARCHAR(100),
      ward_zone VARCHAR(50),
      service_type VARCHAR(100),
      description TEXT,
      status VARCHAR(30) DEFAULT 'Pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function renderPage(rows) {
  const rowsHtml = rows.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.citizen_name}</td>
      <td>${r.ward_zone}</td>
      <td>${r.service_type}</td>
      <td>${r.description}</td>
      <td><span class="badge ${r.status === 'Pending' ? 'pending' : 'resolved'}">${r.status}</span></td>
      <td>${new Date(r.created_at).toLocaleDateString('en-IN')}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>E-Governance Portal | Citizen Services</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; color: #1a1a2e; }
    header { background: linear-gradient(135deg, #1a237e, #283593); color: #fff; padding: 18px 32px; display: flex; align-items: center; gap: 16px; }
    header .emblem { font-size: 2.2rem; }
    header h1 { font-size: 1.4rem; font-weight: 700; letter-spacing: 0.5px; }
    header p { font-size: 0.8rem; opacity: 0.85; margin-top: 2px; }
    .container { max-width: 1100px; margin: 32px auto; padding: 0 16px; }
    .card { background: #fff; border-radius: 10px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); padding: 28px 32px; margin-bottom: 28px; }
    .card h2 { font-size: 1.1rem; color: #1a237e; border-bottom: 2px solid #e8eaf6; padding-bottom: 10px; margin-bottom: 20px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group.full { grid-column: 1 / -1; }
    label { font-size: 0.82rem; font-weight: 600; color: #37474f; }
    input, select, textarea {
      padding: 9px 12px; border: 1px solid #cfd8dc; border-radius: 6px;
      font-size: 0.9rem; transition: border-color 0.2s;
    }
    input:focus, select:focus, textarea:focus { outline: none; border-color: #3949ab; }
    textarea { resize: vertical; min-height: 80px; }
    button[type="submit"] {
      margin-top: 8px; padding: 10px 28px; background: #1a237e; color: #fff;
      border: none; border-radius: 6px; font-size: 0.95rem; font-weight: 600;
      cursor: pointer; transition: background 0.2s;
    }
    button[type="submit"]:hover { background: #283593; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th { background: #e8eaf6; color: #1a237e; padding: 10px 12px; text-align: left; font-weight: 600; }
    td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
    tr:hover td { background: #fafafa; }
    .badge { padding: 3px 10px; border-radius: 12px; font-size: 0.78rem; font-weight: 600; }
    .badge.pending { background: #fff3e0; color: #e65100; }
    .badge.resolved { background: #e8f5e9; color: #2e7d32; }
    .empty { text-align: center; color: #90a4ae; padding: 24px; }
    footer { text-align: center; padding: 18px; font-size: 0.78rem; color: #78909c; }
    @media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <div class="emblem">🏛️</div>
    <div>
      <h1>E-Governance Citizen Services Portal</h1>
      <p>Property Tax | Civic Grievance | Municipal Services</p>
    </div>
  </header>
  <div class="container">
    <div class="card">
      <h2>📋 Submit a New Request</h2>
      <form action="/submit" method="POST">
        <div class="form-grid">
          <div class="form-group">
            <label for="citizen_name">Citizen Name</label>
            <input type="text" id="citizen_name" name="citizen_name" placeholder="Full Name" required>
          </div>
          <div class="form-group">
            <label for="ward_zone">Ward / Zone</label>
            <input type="text" id="ward_zone" name="ward_zone" placeholder="e.g. Ward 12 - North Zone" required>
          </div>
          <div class="form-group">
            <label for="service_type">Service Type</label>
            <select id="service_type" name="service_type" required>
              <option value="" disabled selected>Select a service</option>
              <option>Property Tax Assessment</option>
              <option>Property Tax Payment Issue</option>
              <option>Road / Pothole Complaint</option>
              <option>Water Supply Grievance</option>
              <option>Sanitation / Waste Management</option>
              <option>Street Light Complaint</option>
              <option>Birth / Death Certificate</option>
              <option>Building Plan Approval</option>
              <option>Other Civic Issue</option>
            </select>
          </div>
          <div class="form-group full">
            <label for="description">Description</label>
            <textarea id="description" name="description" placeholder="Describe your issue or request in detail..." required></textarea>
          </div>
        </div>
        <button type="submit">Submit Request</button>
      </form>
    </div>
    <div class="card">
      <h2>📂 Submitted Requests</h2>
      ${rows.length === 0
        ? '<p class="empty">No requests submitted yet.</p>'
        : `<table>
            <thead><tr><th>#</th><th>Name</th><th>Ward/Zone</th><th>Service</th><th>Description</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
           </table>`}
    </div>
  </div>
  <footer>E-Governance Portal &copy; ${new Date().getFullYear()} | Powered by Node.js &amp; MySQL</footer>
</body>
</html>`;
}

app.get('/', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM citizen_requests ORDER BY created_at DESC');
  res.send(renderPage(rows));
});

app.post('/submit', async (req, res) => {
  const { citizen_name, ward_zone, service_type, description } = req.body;
  await db.execute(
    'INSERT INTO citizen_requests (citizen_name, ward_zone, service_type, description) VALUES (?, ?, ?, ?)',
    [citizen_name, ward_zone, service_type, description]
  );
  res.redirect('/');
});

app.get('/health', async (req, res) => {
  try {
    await db.execute('SELECT 1');
    res.status(200).json({ status: 'UP', database: 'CONNECTED' });
  } catch {
    res.status(500).json({ status: 'DOWN', database: 'DISCONNECTED' });
  }
});

(async () => {
  await connectWithRetry();
  await initDB();
  app.listen(3000, () => console.log('Server running on port 3000'));
})();
