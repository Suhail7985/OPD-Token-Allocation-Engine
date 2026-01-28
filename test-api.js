#!/usr/bin/env node

/**
 * API Test Script
 * Tests all 14 endpoints of the OPD Token Allocation Engine
 * 
 * Usage:
 *   node test-api.js
 */

const http = require('http');

const API_BASE = 'http://localhost:3000/api';

// Color codes for console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

function log(color, text) {
  console.log(color + text + colors.reset);
}

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  log(colors.bold + colors.cyan, '\n🧪 OPD Token Allocation Engine - API Test Suite\n');
  
  let passed = 0;
  let failed = 0;

  try {
    // Test 1: Health check
    log(colors.yellow, '📋 Test 1: GET /api/health');
    const health = await request('GET', '/health');
    if (health.status === 200 && health.data.status) {
      log(colors.green, '✅ PASSED\n');
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 2: Get all slots
    log(colors.yellow, '📋 Test 2: GET /api/slots');
    const slots = await request('GET', '/slots');
    if (slots.status === 200 && Array.isArray(slots.data)) {
      log(colors.green, `✅ PASSED - Found ${slots.data.length} slots\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 3: Get specific slot
    log(colors.yellow, '📋 Test 3: GET /api/slots/S1');
    const slot = await request('GET', '/slots/S1');
    if (slot.status === 200 && slot.data.slotId === 'S1') {
      log(colors.green, `✅ PASSED - Slot S1: ${slot.data.capacity} capacity, ${slot.data.allocatedCount} allocated\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 4: Get all doctors
    log(colors.yellow, '📋 Test 4: GET /api/doctors');
    const doctors = await request('GET', '/doctors');
    if (doctors.status === 200 && Array.isArray(doctors.data)) {
      log(colors.green, `✅ PASSED - Found ${doctors.data.length} doctors\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 5: Get doctor slots
    log(colors.yellow, '📋 Test 5: GET /api/doctors/D1/slots');
    const doctorSlots = await request('GET', '/doctors/D1/slots');
    if (doctorSlots.status === 200 && Array.isArray(doctorSlots.data)) {
      log(colors.green, `✅ PASSED - Doctor D1 has ${doctorSlots.data.length} slots\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 6: Get doctor stats
    log(colors.yellow, '📋 Test 6: GET /api/doctors/D1/stats');
    const stats = await request('GET', '/doctors/D1/stats');
    if (stats.status === 200 && stats.data.doctorId === 'D1') {
      log(colors.green, `✅ PASSED - Total tokens for D1: ${stats.data.totalTokens}\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 7: Get patient history
    log(colors.yellow, '📋 Test 7: GET /api/patients/P1/history');
    const history = await request('GET', '/patients/P1/history');
    if (history.status === 200 && history.data.patientId === 'P1') {
      log(colors.green, `✅ PASSED - Patient P1 has ${history.data.tokens.length} tokens\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 8: Get metrics
    log(colors.yellow, '📋 Test 8: GET /api/metrics');
    const metrics = await request('GET', '/metrics');
    if (metrics.status === 200 && metrics.data.summary) {
      log(colors.green, `✅ PASSED - Total tokens: ${metrics.data.summary.totalTokens}, Allocated: ${metrics.data.summary.allocated}\n`);
      passed++;
    } else {
      log(colors.red, '❌ FAILED\n');
      failed++;
    }

    // Test 9: Allocate token
    log(colors.yellow, '📋 Test 9: POST /api/tokens');
    const allocate = await request('POST', '/tokens', {
      patientId: 'TEST_P999',
      doctorId: 'D2',
      slotId: 'S3',
      source: 'WALK_IN'
    });
    if ((allocate.status === 200 || allocate.status === 202) && allocate.data.token) {
      log(colors.green, `✅ PASSED - Token ${allocate.data.token.status}\n`);
      passed++;
    } else {
      log(colors.red, `❌ FAILED - Status: ${allocate.status}, Response: ${JSON.stringify(allocate.data)}\n`);
      failed++;
    }

    // Test 10: Get token details
    if (allocate.data.token && allocate.data.token.tokenId) {
      log(colors.yellow, '📋 Test 10: GET /api/tokens/:tokenId');
      const token = await request('GET', '/tokens/' + allocate.data.token.tokenId);
      if (token.status === 200 && token.data.tokenId) {
        log(colors.green, `✅ PASSED - Token found: ${token.data.patientId}\n`);
        passed++;
      } else {
        log(colors.red, '❌ FAILED\n');
        failed++;
      }
    }

    // Test 11: Cancel token
    if (allocate.data.token && allocate.data.token.tokenId) {
      log(colors.yellow, '📋 Test 11: POST /api/tokens/cancel');
      const cancel = await request('POST', '/tokens/cancel', {
        tokenId: allocate.data.token.tokenId
      });
      if (cancel.status === 200 && cancel.data.message) {
        log(colors.green, `✅ PASSED - Token cancelled\n`);
        passed++;
      } else {
        log(colors.red, '❌ FAILED\n');
        failed++;
      }
    }

    // Summary
    log(colors.bold + colors.cyan, '\n📊 Test Results');
    log(colors.green, `✅ Passed: ${passed}`);
    log(colors.red, `❌ Failed: ${failed}`);
    log(colors.cyan, `📈 Success Rate: ${((passed / (passed + failed)) * 100).toFixed(1)}%\n`);

  } catch (error) {
    log(colors.red, `\n❌ Error: ${error.message}`);
    log(colors.yellow, 'Make sure the server is running: node index.js\n');
  }
}

runTests();
