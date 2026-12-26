import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KIOSK_SETTINGS,
  validateParentPinFormat,
  createKioskSettingsWithPin,
  verifyParentPin,
  isAllowedPhoneUri,
  sanitizePhoneNumber,
  normalizeKioskSettings,
  evaluatePinLockout,
  shouldPromptKioskOnStartup,
  sha256HexSync,
} from './kioskLogic';

test('sha256HexSync matches known RFC/FIPS test vector', () => {
  assert.equal(
    sha256HexSync('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256HexSync(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
});

test('validateParentPinFormat requires 4-8 numeric digits', () => {
  assert.equal(validateParentPinFormat('1234').valid, true);
  assert.equal(validateParentPinFormat('847291').valid, true);
  assert.equal(validateParentPinFormat('12345678').valid, true);

  assert.equal(validateParentPinFormat('123').valid, false);
  assert.equal(validateParentPinFormat('123456789').valid, false);
  assert.equal(validateParentPinFormat('12ab').valid, false);
  assert.equal(validateParentPinFormat('').valid, false);
});

test('createKioskSettingsWithPin hashes with unique salt and verifies strictly', () => {
  const r1 = createKioskSettingsWithPin(DEFAULT_KIOSK_SETTINGS, '4590');
  const r2 = createKioskSettingsWithPin(DEFAULT_KIOSK_SETTINGS, '4590');
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.ok(r1.settings && r2.settings);
  assert.notEqual(r1.settings.pinSalt, r2.settings.pinSalt);
  assert.notEqual(r1.settings.pinHash, r2.settings.pinHash);
  assert.ok(!r1.settings.pinHash.includes('4590'));

  assert.equal(verifyParentPin('4590', r1.settings), true);
  assert.equal(verifyParentPin('4591', r1.settings), false);
  assert.equal(verifyParentPin('4590', DEFAULT_KIOSK_SETTINGS), false);
});

test('isAllowedPhoneUri and sanitizePhoneNumber permit phone calls and block unsafe schemes', () => {
  assert.equal(isAllowedPhoneUri('tel:112'), true);
  assert.equal(isAllowedPhoneUri('tel:+905551112233'), true);
  assert.equal(isAllowedPhoneUri('tel:*123#'), true);
  assert.equal(isAllowedPhoneUri('javascript:alert(1)'), false);
  assert.equal(isAllowedPhoneUri('https://example.com'), false);

  assert.equal(sanitizePhoneNumber('+90 (555) 111-22-33;alert'), '+905551112233');
});

test('normalizeKioskSettings drops incomplete/invalid hashes safely', () => {
  const clean = normalizeKioskSettings({
    enabled: true,
    pinSet: true,
    pinSalt: 'short',
    pinHash: 'not-a-hex-hash',
    emergencyPhone: '112abc',
  });
  assert.equal(clean.pinSet, false);
  assert.equal(clean.pinSalt, '');
  assert.equal(clean.pinHash, '');
  assert.equal(clean.emergencyPhone, '112');
});

test('evaluatePinLockout enforces cooldown after repeated failures', () => {
  assert.equal(evaluatePinLockout(2, 1000, 0).isLockedOut, false);
  assert.equal(evaluatePinLockout(5, 1000, 0).isLockedOut, true);
  assert.equal(evaluatePinLockout(5, 10000, 25000).remainingSeconds, 15);
  assert.equal(evaluatePinLockout(5, 26000, 25000).isLockedOut, false);
});

test('shouldPromptKioskOnStartup prompts on native apps without PIN and whenever kiosk enabled', () => {
  assert.equal(shouldPromptKioskOnStartup(DEFAULT_KIOSK_SETTINGS, 'web'), false);
  assert.equal(shouldPromptKioskOnStartup(DEFAULT_KIOSK_SETTINGS, 'android'), true);
  assert.equal(shouldPromptKioskOnStartup(DEFAULT_KIOSK_SETTINGS, 'windows'), true);

  const configured = createKioskSettingsWithPin(
    { ...DEFAULT_KIOSK_SETTINGS, enabled: true, requirePinOnStartup: true },
    '2468'
  ).settings!;
  assert.equal(shouldPromptKioskOnStartup(configured, 'web'), true);
  assert.equal(shouldPromptKioskOnStartup(configured, 'android'), true);
});
