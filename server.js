const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const methodOverride = require('method-override');
const path = require('path');

const app = express();
const db = new Database('school.db');
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret',
  resave: false,
  saveUninitialized: false
}));

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','staff','student','parent')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      author_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(author_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      audience TEXT NOT NULL DEFAULT 'all',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      level TEXT NOT NULL,
      parent_name TEXT,
      phone TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      day TEXT NOT NULL,
      time TEXT NOT NULL,
      coach TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count === 0) {
    const hash = (p) => bcrypt.hashSync(p, 10);
    const addUser = db.prepare('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)');
    addUser.run('Admin', 'admin@school.com', hash('admin123'), 'admin');
    addUser.run('Coach Samir', 'staff@school.com', hash('staff123'), 'staff');
    addUser.run('Student Ali', 'student@school.com', hash('student123'), 'student');
    addUser.run('Parent Omar', 'parent@school.com', hash('parent123'), 'parent');

    db.prepare('INSERT INTO posts (title,body,author_id) VALUES (?,?,1)').run('مرحبا بكم في مدرسة كرة القدم', 'هذا الموقع مخصص لإدارة المدرسة ونشر الأخبار والحصص والتواصل مع الأولياء والطلاب.');
    db.prepare('INSERT INTO announcements (title,body,audience) VALUES (?,?,?)').run('بداية التسجيلات', 'التسجيلات مفتوحة للفئات العمرية من 6 إلى 16 سنة.', 'all');
    db.prepare('INSERT INTO players (name,age,level,parent_name,phone,notes) VALUES (?,?,?,?,?,?)').run('علي بن يوسف', 12, 'متوسط', 'عمر بن يوسف', '0550000000', 'ملتزم بالتدريبات');
    db.prepare('INSERT INTO schedules (title,day,time,coach) VALUES (?,?,?,?)').run('تدريب فئة أقل من 13 سنة', 'السبت', '10:00', 'Coach Samir');
  }
}
initDb();

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user || !roles.includes(req.session.user.role)) return res.status(403).render('error', { message: 'ليست لديك صلاحية الدخول لهذه الصفحة.' });
    next();
  };
}

app.get('/', (req, res) => {
  const posts = db.prepare('SELECT posts.*, users.name AS author FROM posts LEFT JOIN users ON posts.author_id = users.id ORDER BY posts.created_at DESC').all();
  const schedules = db.prepare('SELECT * FROM schedules ORDER BY id DESC LIMIT 5').all();
  res.render('home', { posts, schedules });
});

app.get('/login', (req, res) => res.render('login', { error: null }));
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.render('login', { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.redirect('/dashboard');
});
app.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

app.get('/dashboard', requireAuth, (req, res) => {
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all();
  const schedules = db.prepare('SELECT * FROM schedules ORDER BY id DESC').all();
  const players = db.prepare('SELECT * FROM players ORDER BY id DESC').all();
  const users = db.prepare('SELECT id,name,email,role,created_at FROM users ORDER BY id DESC').all();
  res.render('dashboard', { announcements, schedules, players, users });
});

app.post('/posts', requireAuth, requireRole('admin','staff'), (req, res) => {
  db.prepare('INSERT INTO posts (title,body,author_id) VALUES (?,?,?)').run(req.body.title, req.body.body, req.session.user.id);
  res.redirect('/');
});
app.post('/announcements', requireAuth, requireRole('admin','staff'), (req, res) => {
  db.prepare('INSERT INTO announcements (title,body,audience) VALUES (?,?,?)').run(req.body.title, req.body.body, req.body.audience || 'all');
  res.redirect('/dashboard');
});
app.post('/players', requireAuth, requireRole('admin','staff'), (req, res) => {
  db.prepare('INSERT INTO players (name,age,level,parent_name,phone,notes) VALUES (?,?,?,?,?,?)').run(req.body.name, req.body.age, req.body.level, req.body.parent_name, req.body.phone, req.body.notes);
  res.redirect('/dashboard');
});
app.post('/schedules', requireAuth, requireRole('admin','staff'), (req, res) => {
  db.prepare('INSERT INTO schedules (title,day,time,coach) VALUES (?,?,?,?)').run(req.body.title, req.body.day, req.body.time, req.body.coach);
  res.redirect('/dashboard');
});
app.post('/users', requireAuth, requireRole('admin'), (req, res) => {
  const password = bcrypt.hashSync(req.body.password, 10);
  db.prepare('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)').run(req.body.name, req.body.email, password, req.body.role);
  res.redirect('/dashboard');
});

app.listen(PORT, () => console.log(`Football school portal running on http://localhost:${PORT}`));
