const http = require('http');
const url = require('url');
const { Client } = require('pg');

const db = new Client({
  host: 'postgres-service',
  user: 'admin',
  password: 'admin',
  database: 'people',
  port: 5432
});

db.connect()
  .then(() => console.log('Connected to PostgreSQL'))
  .catch(err => console.error('DB connection error', err));

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);

  // -------- ADD DETAILS --------
  if (req.method === 'POST' && parsed.pathname === '/add') {
    let body = '';

    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { name, age, class: cls, roll, address } = JSON.parse(body);

        await db.query(
          `INSERT INTO users(name, age, class, roll, address)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (name)
           DO UPDATE SET age=$2, class=$3, roll=$4, address=$5`,
          [name, age, cls, roll, address]
        );

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'saved' }));
      } catch (err) {
        console.error(err);
        res.writeHead(500);
        res.end('DB error');
      }
    });
    return;
  }

  // -------- GET DETAILS --------
  if (req.method === 'GET' && parsed.pathname.startsWith('/get/')) {
    const name = parsed.pathname.split('/')[2];

    db.query(
      'SELECT * FROM users WHERE LOWER(name)=LOWER($1)',
      [name]
    ).then(result => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.rows[0] || {}));
    }).catch(err => {
      console.error(err);
      res.writeHead(500);
      res.end('DB error');
    });
    return;
  }

  res.writeHead(200);
  res.end('Backend running');
});

server.listen(3000, () => {
  console.log('Backend running on port 3000');
});
