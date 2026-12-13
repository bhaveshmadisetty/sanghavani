import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passbookLine, passbookText } from '../public/passbook.js';
import { newMeeting, commitEntry } from '../public/ledger.js';
import { SEED_GROUPS } from '../public/data.js';

const ujala = SEED_GROUPS.find(g => g.id === 'ujala');
const thamarai = SEED_GROUPS.find(g => g.id === 'thamarai');

function meetingWith(group, entries, absent = []) {
  const m = newMeeting(group, '2026-12-13');
  for (const mem of group.members) m.attendance[mem.id] = absent.includes(mem.name) ? 'absent' : 'present';
  for (const [name, fields] of Object.entries(entries)) commitEntry(m, group.members.find(x => x.name === name).id, fields);
  return m;
}

test('she hears what she paid today and her balances after it', () => {
  const sunita = ujala.members.find(m => m.name === 'Sunita');   // savings 1500, loan 4000
  const m = meetingWith(ujala, { Sunita: { savings: 100, repayment: 500, interest: 40 } });
  const en = passbookLine(sunita, ujala, m, 'en', 'AB12-CD34');
  assert.match(en.say, /Sunita, today you paid savings of 100 rupees, a loan repayment of 500 rupees, interest of 40 rupees\./);
  assert.match(en.say, /total savings are 1600 rupees\. Loan left: 3500 rupees\./);
  assert.match(en.say, /Due at the next meeting: 135 rupees\./);   // fixed savings 100 + 1% of 3500
  assert.match(en.say, /AB12-CD34/);
  const hi = passbookLine(sunita, ujala, m, 'hi');
  assert.match(hi.say, /^सुनीता, आज आपने जमा किया: बचत 100 रुपये, किस्त 500 रुपये, ब्याज 40 रुपये।/);
  assert.match(hi.gloss, /^Sunita, today you paid/);
});

test('absent members and members with no loan get the right sentence', () => {
  const m = meetingWith(thamarai, { Meena: { savings: 100 } }, ['Fathima']);
  const meena = passbookLine(thamarai.members.find(x => x.name === 'Meena'), thamarai, m, 'ta');
  assert.match(meena.say, /மீனா/);
  assert.match(meena.say, /கடன் இல்லை/);
  const fathima = passbookLine(thamarai.members.find(x => x.name === 'Fathima'), thamarai, m, 'en');
  assert.match(fathima.say, /absent from today's meeting.*total savings are 2600/);
});

test('languages without passbook sentences fall back to English', () => {
  const m = meetingWith(ujala, { Rekha: { savings: 100 } });
  const line = passbookLine(ujala.members.find(x => x.name === 'Rekha'), ujala, m, 'mr');
  assert.equal(line.lang, 'en');
  assert.match(passbookText(ujala.members.find(x => x.name === 'Rekha'), ujala, m, 'en'), /₹1,300 savings · ₹0 loan/);
});
