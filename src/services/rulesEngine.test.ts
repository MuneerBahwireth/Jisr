import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_SUBMIT_DEFENSE_TEXT,
  calculateIntegrityLevel,
  calculateLockedUntil,
  determinePassStatus,
  filterAndSortQualifiedCandidates,
  getRetakeLockStatus,
  pickNonRepeatingFallbackTask,
  validateCandidateRegistration,
  validateDefenseAnswer,
  validateSolutionSubmission,
  validateSpecializationForm,
} from './rulesEngine';
import { createSeedDatabase } from './database';

test('candidate registration validation rejects empty, short, and inactive specializations', () => {
  const db = createSeedDatabase();

  const emptyRes = validateCandidateRegistration(
    {
      full_name: '',
      university_major: '',
      city: '',
      selected_specialization_id: '',
    },
    db.specializations
  );
  assert.equal(emptyRes.isValid, false);
  assert.ok(emptyRes.errors.full_name);
  assert.ok(emptyRes.errors.university_major);
  assert.ok(emptyRes.errors.city);
  assert.ok(emptyRes.errors.selected_specialization_id);

  const inactiveRes = validateCandidateRegistration(
    {
      full_name: 'معين العباسي',
      university_major: 'تقنية معلومات',
      city: 'صنعاء',
      selected_specialization_id: 'spec_ui_ux',
    },
    db.specializations
  );
  assert.equal(inactiveRes.isValid, false);
  assert.ok(inactiveRes.errors.selected_specialization_id);

  const validRes = validateCandidateRegistration(
    {
      full_name: 'معين العباسي',
      university_major: 'تقنية معلومات',
      city: 'صنعاء',
      selected_specialization_id: 'spec_web_dev',
    },
    db.specializations
  );
  assert.equal(validRes.isValid, true);
  assert.deepEqual(validRes.errors, {});
});

test('solution submission validation enforces 20..5000 trimmed character bounds', () => {
  assert.equal(validateSolutionSubmission('   ').isValid, false);
  assert.equal(validateSolutionSubmission('short code').isValid, false);
  assert.equal(validateSolutionSubmission('a'.repeat(5001)).isValid, false);

  const ok = validateSolutionSubmission(
    'function sum(arr) { return arr.reduce((a, b) => a + b, 0); }'
  );
  assert.equal(ok.isValid, true);
});

test('defense answer validation requires text on manual submit and uses fallback text on auto-submit', () => {
  const manualEmpty = validateDefenseAnswer('   ', false);
  assert.equal(manualEmpty.isValid, false);

  const autoEmpty = validateDefenseAnswer('   ', true);
  assert.equal(autoEmpty.isValid, true);
  assert.equal(autoEmpty.normalizedAnswer, AUTO_SUBMIT_DEFENSE_TEXT);

  const validManual = validateDefenseAnswer(
    'استخدمت Map لضمان تعقيد زمني O(n) ومنع التكرار.',
    false
  );
  assert.equal(validManual.isValid, true);
});

test('deterministic pass threshold enforces >= 70 boundary strictly', () => {
  assert.equal(determinePassStatus(69), 'failed');
  assert.equal(determinePassStatus(69.4), 'failed');
  assert.equal(determinePassStatus(70), 'passed');
  assert.equal(determinePassStatus(86), 'passed');
  assert.equal(determinePassStatus(100), 'passed');
});

test('integrity level calculation follows exact deterministic rules', () => {
  assert.equal(calculateIntegrityLevel(0, 0), 'عالية');
  assert.equal(calculateIntegrityLevel(1, 0), 'متوسطة');
  assert.equal(calculateIntegrityLevel(2, 2), 'متوسطة');
  assert.equal(calculateIntegrityLevel(3, 0), 'تتطلب مراجعة');
  assert.equal(calculateIntegrityLevel(0, 3), 'تتطلب مراجعة');
});

test('retake lock status locks failed attempts and unlocks after expiry', () => {
  const now = Date.parse('2026-11-26T10:00:00.000Z');
  const lockedUntil = calculateLockedUntil('failed', 5, now);
  assert.ok(lockedUntil);
  assert.equal(calculateLockedUntil('passed', 0, now), null);

  const db = createSeedDatabase();
  const tariqLock = getRetakeLockStatus(
    db.candidate_attempts,
    'cand_tariq',
    'spec_web_dev',
    Date.now()
  );
  assert.equal(tariqLock.isLocked, true);
  assert.ok(tariqLock.remainingMs > 0);
  assert.equal(tariqLock.lockedAttempt?.id, 'att_tariq_1');

  // After fast-forward 10 days into future
  const futureMs = Date.now() + 10 * 86_400_000;
  const unlocked = getRetakeLockStatus(
    db.candidate_attempts,
    'cand_tariq',
    'spec_web_dev',
    futureMs
  );
  assert.equal(unlocked.isLocked, false);
});

test('company dashboard filter excludes failed attempts, keeps boundary 70, and sorts descending', () => {
  const db = createSeedDatabase();
  const rows = filterAndSortQualifiedCandidates(
    db.candidate_attempts,
    db.candidates,
    db.specializations,
    { specializationId: 'all', minScore: 70, searchQuery: '' }
  );

  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((r) => [r.candidate.full_name, r.attempt.skill_score]),
    [
      ['سارة الحربي', 92],
      ['معين العباسي', 86],
      ['خالد المنصور', 70],
    ]
  );

  // Filter by minimum score 85 excludes boundary 70
  const highOnly = filterAndSortQualifiedCandidates(
    db.candidate_attempts,
    db.candidates,
    db.specializations,
    { specializationId: 'spec_web_dev', minScore: 85, searchQuery: '' }
  );
  assert.equal(highOnly.length, 2);

  // Search by name
  const moeenOnly = filterAndSortQualifiedCandidates(
    db.candidate_attempts,
    db.candidates,
    db.specializations,
    { specializationId: 'all', minScore: 70, searchQuery: 'معين' }
  );
  assert.equal(moeenOnly.length, 1);
  assert.equal(moeenOnly[0].candidate.id, 'cand_moeen');
});

test('non-repeating fallback task picker avoids previous topic_tags', () => {
  const db = createSeedDatabase();
  const picked = pickNonRepeatingFallbackTask(
    db.tasks_bank,
    'spec_web_dev',
    ['cart_pricing_dedup', 'api_rate_limiter_window']
  );
  assert.ok(picked);
  assert.equal(picked?.topic_tag, 'async_retry_batch_queue');
});

test('specialization admin form validation catches missing prompt/rubric fields', () => {
  const bad = validateSpecializationForm({
    name_ar: 'أ',
    name_en: '',
    description: 'قصير',
    system_prompt: 'قصير',
    rubric_criteria: 'قصير',
    task_format: 'code',
  });
  assert.equal(bad.isValid, false);
  assert.ok(bad.errors.name_ar);
  assert.ok(bad.errors.system_prompt);
  assert.ok(bad.errors.rubric_criteria);
});
