import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve('D:/appchaybo/duanaaa');
const msg = process.argv.slice(2).join(' ').trim() || `Moe Run update ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: opts.stdio || 'pipe' });
}

try {
  console.log('1/4 Checking unit tests before deploy...');
  run('node', ['--test', path.join(ROOT, 'tests', 'tracker.test.mjs')], { stdio: 'inherit' });

  console.log('2/4 Checking git remote origin...');
  let remoteUrl = '';
  try {
    remoteUrl = run('git', ['remote', 'get-url', 'origin']).trim();
  } catch {
    console.error('\nChưa gắn remote GitHub (`origin`). Làm 2 bước một lần duy nhất:');
    console.error('  1) Tạo repo trống tên "moe-run" trên https://github.com/new');
    console.error('  2) Vào Settings -> Pages -> Source: chọn "GitHub Actions"');
    console.error('  3) Chạy lệnh:');
    console.error('     git -C D:\\appchaybo\\duanaaa remote add origin https://github.com/<username>/moe-run.git');
    console.error('     node D:\\appchaybo\\duanaaa\\scripts\\deploy-github.mjs "Moe Run v18"');
    process.exit(1);
  }
  console.log(`   origin = ${remoteUrl}`);

  console.log('3/4 Staging & committing changes...');
  run('git', ['add', '-A'], { stdio: 'inherit' });
  const status = run('git', ['status', '--porcelain']).trim();
  if (status) {
    run('git', ['commit', '-m', msg], { stdio: 'inherit' });
  } else {
    console.log('   Working tree clean (pushing existing commits).');
  }

  console.log('4/4 Pushing to origin main (GitHub Actions will deploy Pages)...');
  run('git', ['push', '-u', 'origin', 'main'], { stdio: 'inherit' });
  console.log('\nDEPLOY_PUSH_OK — GitHub Actions sẽ phát hành HTTPS sau ~30 giây!');
} catch (err) {
  console.error('DEPLOY_ERR:', err.message);
  process.exit(1);
}
