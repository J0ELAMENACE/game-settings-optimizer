import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { capsuleUrlFrom, coverFile, imageTypeOf, parseAppid, sniffImageType, steamCoverUrl } from './covers.cjs';

describe('parseAppid', () => {
  it('accepte un entier positif (nombre ou chaîne)', () => {
    expect(parseAppid(1091500)).toBe(1091500);
    expect(parseAppid('730')).toBe(730);
  });
  it.each(['0', '-1', '01', '1.5', '1e5', '123456789', '../730', '730/', ' 730', '', null, {}, 1.5, -3])('rejette %s', (v) => {
    expect(parseAppid(v)).toBeNull();
  });
});

describe('coverFile', () => {
  const dir = path.resolve('/tmp/gso-covers');
  it('reste confiné au dossier du cache', () => {
    expect(coverFile(dir, 730)).toBe(path.join(dir, '730.img'));
  });
  it.each(['../../windows/system32', '..', 'a/b', '730\\..\\x'])('refuse le chemin %s', (v) => {
    expect(coverFile(dir, v)).toBeNull();
  });
});

describe('types d’image', () => {
  it('n’accepte que jpeg et png, paramètres ignorés', () => {
    expect(imageTypeOf('image/jpeg; charset=binary')).toBe('image/jpeg');
    expect(imageTypeOf('IMAGE/PNG')).toBe('image/png');
    expect(imageTypeOf('image/svg+xml')).toBeNull();
    expect(imageTypeOf('text/html')).toBeNull();
    expect(imageTypeOf(undefined)).toBeNull();
  });
  it('reconnaît les signatures binaires', () => {
    expect(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe('image/png');
    expect(sniffImageType(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
  });
});

describe('capsuleUrlFrom', () => {
  const ok = { response: { store_items: [{ appid: 2807960, assets: { library_capsule: '5efba891507f611d94ef6685cc2af7cd0640f55d/library_capsule.jpg' } }] } };
  it('construit l’URL de la vraie cover sur l’hôte fixe', () => {
    const url = capsuleUrlFrom(2807960, ok)!;
    expect(new URL(url).host).toBe('shared.steamstatic.com');
    expect(url.endsWith('/2807960/5efba891507f611d94ef6685cc2af7cd0640f55d/library_capsule.jpg')).toBe(true);
  });
  it.each([
    ['chemin remontant', '../../../evil/library_capsule.jpg'],
    ['hôte injecté', '//evil.com/x/library_capsule.jpg'],
    ['empreinte trop courte', 'abc/library_capsule.jpg'],
    ['autre fichier', '5efba891507f611d94ef6685cc2af7cd0640f55d/x.svg'],
  ])('rejette : %s', (_l, capsule) => {
    expect(capsuleUrlFrom(1, { response: { store_items: [{ appid: 1, assets: { library_capsule: capsule } }] } })).toBeNull();
  });
  it('rejette un autre appid ou une réponse mal formée', () => {
    expect(capsuleUrlFrom(730, ok)).toBeNull();
    expect(capsuleUrlFrom(1, null)).toBeNull();
    expect(capsuleUrlFrom(1, { response: { store_items: 'x' } })).toBeNull();
  });
});

describe('steamCoverUrl', () => {
  it('construit une URL sur l’hôte fixe', () => {
    expect(new URL(steamCoverUrl(730)).host).toBe('shared.steamstatic.com');
  });
});
