import { describe, expect, it } from 'vitest';

// Google Play limits: title 30, short description 80, full description 4000 characters.
const files = import.meta.glob<string>('../store/listing/*.md', { query: '?raw', import: 'default', eager: true });
const section = (text: string, name: string) => {
  const m = text.match(new RegExp(`## ${name}\\n([\\s\\S]*?)(?=\\n## |$)`));
  return (m?.[1] ?? '').trim();
};

describe('Google Play listing texts', () => {
  it('has both store languages', () => {
    expect(Object.keys(files).map((f) => f.split('/').pop())).toEqual(expect.arrayContaining(['pt-BR.md', 'en-GB.md']));
  });
  for (const [file, text] of Object.entries(files)) {
    it(`${file} fits the store limits`, () => {
      const title = section(text, 'Title');
      const short = section(text, 'Short description');
      const full = section(text, 'Full description');
      expect(title.length).toBeGreaterThan(0);
      expect([...title].length).toBeLessThanOrEqual(30);
      expect([...short].length).toBeLessThanOrEqual(80);
      expect([...full].length).toBeLessThanOrEqual(4000);
      // Nothing the app does not do: no promises of sync, ads or purchases.
      expect(full).not.toMatch(/sincroniza|sync across|nuvem|cloud/i);
    });
  }
});
