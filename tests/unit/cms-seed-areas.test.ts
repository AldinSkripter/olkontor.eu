import { describe, expect, it } from 'vitest';
import { AREAS } from '../../prisma/seed-data/areas';
import { validateLanding } from '@/lib/services/cms';

/** Die mitgelieferten Ortstexte müssen den eigenen Doorway-Schutz bestehen (eigenständig, ausreichend lang, nicht untereinander ähnlich). */
describe('Seed-Einsatzgebiete vs. Landingpage-Guardrail', () => {
  const withText = AREAS.filter((a) => a.body && a.intro);
  it('hat Ortstexte', () => expect(withText.length).toBeGreaterThan(0));
  for (const a of withText) {
    it(`${a.name}: Landingpage aktivierbar`, () => {
      const others = AREAS.filter((o) => o.slug !== a.slug);
      expect(validateLanding({ name: a.name, confirmed: true, landingEnabled: true, intro: a.intro, body: a.body }, others)).toBeNull();
    });
  }
});
