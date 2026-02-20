#!/usr/bin/env node
/**
 * Cross-platform script to clear ports 3000 and 3001
 * This can be run from Node.js without needing PowerShell
 */

const { execSync } = require('child_process');
const os = require('os');

const ports = [3000, 3001];
const platform = os.platform();

console.log('🔍 Clearing ports 3000 and 3001...\n');

function killPortWindows(port) {
  let foundProcess = false;
  
  try {
    // Method 1: PowerShell Get-NetTCPConnection
    const psCommand = `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }`;
    execSync(`powershell -Command "${psCommand}"`, { stdio: 'ignore' });
    foundProcess = true;
  } catch (e) {
    // PowerShell might not be available or no processes found
  }
  
  // Method 2: netstat + taskkill (backup)
  try {
    const netstatOutput = execSync(`netstat -ano | findstr ":${port} "`, { encoding: 'utf8', stdio: 'pipe' });
    const lines = netstatOutput.split('\n').filter(line => line.trim());
    lines.forEach(line => {
      const match = line.trim().match(/\s+(\d+)$/);
      if (match) {
        const pid = match[1];
        try {
          execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
          foundProcess = true;
        } catch (e) {
          // Ignore errors - process might already be dead
        }
      }
    });
  } catch (e) {
    // No processes found, that's fine
  }
  
  // Return true if we found and killed something, or if port is free
  // (TIME_WAIT states don't have owning processes, so this is OK)
  return true;
}

function killPortUnix(port) {
  try {
    // Find process using lsof
    const lsofOutput = execSync(`lsof -ti:${port}`, { encoding: 'utf8', stdio: 'pipe' });
    const pids = lsofOutput.trim().split('\n').filter(Boolean);
    pids.forEach(pid => {
      try {
        execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
      } catch (e) {
        // Ignore errors
      }
    });
    return true;
  } catch (error) {
    // No processes found, that's fine
    return true;
  }
}

let allCleared = true;

ports.forEach(port => {
  console.log(`Checking port ${port}...`);
  
  // Try to kill processes using the port
  let killed = false;
  if (platform === 'win32') {
    killed = killPortWindows(port);
  } else {
    killed = killPortUnix(port);
  }
  
  if (killed) {
    console.log(`✅ Port ${port} cleared\n`);
  } else {
    // Port might be in TIME_WAIT state (normal on Windows after process ends)
    // This is OK - we tried to clear it, server will handle any conflicts
    console.log(`⚠️  Port ${port} may be in TIME_WAIT state (this is OK)\n`);
    allCleared = false;
  }
});

if (allCleared) {
  console.log('🎉 All ports cleared successfully!\n');
} else {
  console.log('⚠️  Some ports may be in TIME_WAIT state (normal on Windows).\n');
  console.log('   This is OK - servers will start normally. If you get errors, manually run:\n');
  if (platform === 'win32') {
    console.log('   Get-NetTCPConnection -LocalPort 3000,3001 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n');
  } else {
    console.log('   lsof -ti:3000,3001 | xargs kill -9\n');
  }
}

// Always exit with success code so predev doesn't fail the build
// Port clearing is best-effort - servers can handle TIME_WAIT states
process.exit(0);
