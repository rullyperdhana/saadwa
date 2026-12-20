CREATE TABLE admin (
 id TINYINT PRIMARY KEY, name VARCHAR(60) NOT NULL, password_hash VARCHAR(192) NOT NULL
);
CREATE TABLE sessions (
 digest CHAR(64) PRIMARY KEY, expires DATETIME NOT NULL
);
CREATE TABLE apps (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE devices (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE,
 label VARCHAR(32) NOT NULL DEFAULT 'Perangkat simulasi', enabled BOOLEAN NOT NULL DEFAULT 0
);
CREATE TABLE app_devices (
 app_id INT UNSIGNED NOT NULL, device_id INT UNSIGNED NOT NULL,
 PRIMARY KEY(app_id, device_id),
 FOREIGN KEY(app_id) REFERENCES apps(id), FOREIGN KEY(device_id) REFERENCES devices(id)
);
CREATE TABLE templates (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE, body VARCHAR(500) NOT NULL
);
CREATE TABLE messages (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, request_id CHAR(36) NOT NULL UNIQUE,
 app_id INT UNSIGNED NOT NULL, device_id INT UNSIGNED NOT NULL,
 recipient VARCHAR(80) NOT NULL,title VARCHAR(50) NOT NULL,body VARCHAR(500) NOT NULL,
 status ENUM('sent','queued','failed') NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(app_id) REFERENCES apps(id), FOREIGN KEY(device_id) REFERENCES devices(id),
 INDEX by_app(app_id,created_at), INDEX by_time(created_at)
);
INSERT INTO apps(name) VALUES ('E-CALK PRO v2'),('E-CALK PRO Tapin'),('E-CALK PRO');
INSERT INTO devices(name,enabled) VALUES ('BPKAD Utama',1),('Tim Pembina',1),('BPKAD Cadangan',0);
INSERT INTO app_devices VALUES (1,1),(1,2),(2,2),(2,3),(3,1),(3,3);
INSERT INTO templates(name,body) VALUES
('Pengingat pengisian CaLK','Mohon lengkapi penjelasan CaLK melalui aplikasi E-CALK PRO.'),
('Pemberitahuan revisi','Terdapat catatan revisi dari Pembina. Silakan periksa paket LK Anda.'),
('Persetujuan akun','Akun Anda telah disetujui. Silakan masuk ke aplikasi.');
