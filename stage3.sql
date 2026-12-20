CREATE TABLE IF NOT EXISTS api_keys (
 app_id INT UNSIGNED PRIMARY KEY,
 digest CHAR(64) UNIQUE NOT NULL, suffix CHAR(6) NOT NULL,
 FOREIGN KEY(app_id) REFERENCES apps(id)
);
CREATE TABLE IF NOT EXISTS outbox (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 app_id INT UNSIGNED NOT NULL, device_id INT UNSIGNED NOT NULL,
 sender VARCHAR(32) NOT NULL, recipient VARCHAR(16) NOT NULL,
 body VARCHAR(500) NOT NULL, request_id CHAR(36) NOT NULL,
 status ENUM('queued','sending','sent','failed','unknown','cancelled') DEFAULT 'queued' NOT NULL,
 reason VARCHAR(100), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY(app_id,request_id), INDEX(status,id),
 FOREIGN KEY(app_id) REFERENCES apps(id), FOREIGN KEY(device_id) REFERENCES devices(id)
);
