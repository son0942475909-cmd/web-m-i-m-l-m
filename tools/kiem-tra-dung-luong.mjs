// Chỉ đọc tên và kích thước, không gửi dữ liệu, không xóa tệp.
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const generated = new Set(['.git', 'node_modules', '.cache', '.vite', '.firebase', 'build', 'dist', 'dist-server', 'coverage', 'security-logs']);
const total = new Map();
const large = [];
const mb = n => (n / 1e6).toFixed(2) + ' MB';

function scan(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, item.name);
    if (item.isDirectory()) {
      scan(full);
      continue;
    }
    if (!item.isFile()) continue;
    const name = relative(root, full).split(sep).join('/');
    const bytes = statSync(full).size;
    const automatic = name.split('/').find(part => generated.has(part));
    const label = automatic || (name.startsWith('public/assets/aistudio/') ? 'public/assets/aistudio'
      : name.startsWith('public/videos/') ? 'public/videos' : 'Mã nguồn và các tệp còn lại');
    total.set(label, (total.get(label) ?? 0) + bytes);
    if (!automatic && bytes >= 1e6) large.push({ name, bytes });
  }
}

scan(root);
console.log('Dung lượng trên đĩa, chưa nén. Cách tính của nền tảng phát hành có thể khác.');
for (const [key, size] of [...total].sort((a, b) => b[1] - a[1])) console.log(mb(size), key);
console.log('Các tệp từ 1 MB bên ngoài thư mục sinh tự động');
for (const { name, bytes } of large.sort((a, b) => b.bytes - a.bytes).slice(0, 25)) console.log(mb(bytes), name);
if (!large.length) console.log('Không có.');
