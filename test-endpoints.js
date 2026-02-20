/**
 * END-TO-END API TEST SCRIPT
 * Run this after completing setup to verify all endpoints work
 * 
 * Usage: node test-endpoints.js
 */

const API_BASE = 'http://localhost:3001/api';

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.cyan}ℹ${colors.reset} ${msg}`),
  warning: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  section: (msg) => console.log(`\n${colors.blue}━━━ ${msg} ━━━${colors.reset}`),
};

async function testEndpoint(name, url, method = 'GET', headers = {}) {
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });

    if (response.ok || response.status === 401) {
      // 401 is OK if not authenticated
      log.success(`${name}: ${response.status}`);
      return true;
    } else {
      log.error(`${name}: ${response.status} ${response.statusText}`);
      return false;
    }
  } catch (error) {
    log.error(`${name}: ${error.message}`);
    return false;
  }
}

async function runTests() {
  log.section('Testing Core API Endpoints');

  const tests = [
    // Core endpoints
    ['Health Check', '/health'],
    ['Skills List', '/skills'],
    ['Sessions List', '/sessions'],
    ['Timetables List', '/timetables'],
    
    // Analytics
    ['Analytics Summary', '/analytics/summary'],
    ['Analytics Streak', '/analytics/streak'],
    
    // Gamification
    ['User Progress (XP)', '/gamification/progress'],
    ['Achievements', '/gamification/achievements'],
    ['Leaderboard', '/gamification/leaderboard'],
    
    // Stage 3 Features
    ['Notes List', '/notes'],
    ['Flashcards List', '/flashcards'],
    ['Learning Plans', '/learning-plans'],
    ['AI Study Suggestions', '/ai/suggestions'],
    
    // Stage 4 Features
    ['Portfolio Data', '/portfolio/data'],
    ['Portfolio Snapshots', '/portfolio/snapshots'],
    ['Recommendations', '/recommendations'],
    ['Journal Entries', '/journal/entries'],
    ['Profile', '/profile'],
    ['Chat Conversations', '/chat/conversations'],
    ['Resources', '/resources'],
  ];

  let passed = 0;
  let failed = 0;

  for (const [name, url] of tests) {
    const result = await testEndpoint(name, url);
    if (result) passed++;
    else failed++;
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  log.section('Test Results');
  console.log(`Total: ${passed + failed} tests`);
  log.success(`Passed: ${passed}`);
  if (failed > 0) {
    log.error(`Failed: ${failed}`);
  }

  log.section('Database Tables Check');
  log.info('Run VERIFY_SETUP.sql in Supabase to check tables');
  
  log.section('Environment Variables Check');
  log.info('Required in apps/api/.env:');
  console.log('  - SUPABASE_URL');
  console.log('  - SUPABASE_ANON_KEY');
  console.log('  - SUPABASE_SERVICE_KEY');
  console.log('  - GEMINI_API_KEY (for AI features)');
  console.log('  - AI_PROVIDER=gemini');
  
  log.section('Next Steps');
  if (failed > 0) {
    log.warning('Some endpoints failed. Common fixes:');
    console.log('  1. Run FINAL_FIX_STAGE4.sql in Supabase SQL Editor');
    console.log('  2. Verify environment variables in apps/api/.env');
    console.log('  3. Restart API server: pnpm dev:api');
    console.log('  4. Check API terminal for error messages');
  } else {
    log.success('All endpoints responding! Test features in the browser:');
    console.log('  → http://localhost:3000/portfolio');
    console.log('  → http://localhost:3000/profile');
    console.log('  → http://localhost:3000/journal');
    console.log('  → http://localhost:3000/');
  }

  process.exit(failed > 0 ? 1 : 0);
}

// Check if API server is running
async function checkServer() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) throw new Error('Health check failed');
    log.success('API server is running on port 3001');
    return true;
  } catch (error) {
    log.error(`API server not responding on port 3001`);
    log.warning('Start the API server first: pnpm dev:api');
    process.exit(1);
  }
}

// Main execution
(async () => {
  console.log(`${colors.cyan}
╔══════════════════════════════════════════════════════════╗
║     STUDY TRACKER - END-TO-END API TEST SUITE           ║
╚══════════════════════════════════════════════════════════╝${colors.reset}
`);

  await checkServer();
  await runTests();
})();

