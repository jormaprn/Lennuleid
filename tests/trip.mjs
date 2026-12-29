import {extract,links} from '../app/api/trip.ts'
import assert from 'node:assert/strict'
const parse=s=>extract('Ryanair <b>Tallinn – Dublin – Tallinn alates 44€</b> '+s,0,'2026-12-29','2027-12-29')
assert.deepEqual(parse('14.01 - 17.01 14.01 - 17.01 31.02 - 03.03 22.12.2026 - 24.12.2026')[0].dates,[{d:'2027-01-14',r:'2027-01-17'}])
assert.deepEqual(parse('30.12 – 02.01')[0].dates,[{d:'2026-12-30',r:'2027-01-02'}])
assert.equal(parse('välja müüdud 14.01 - 17.01').length,0)
assert.equal(parse('14.01 - 12.01').length,0)
assert.deepEqual(links('<a href="https://other.invalid/odavad-lennupiletid/tallinn">44€</a><a href="/odavad-lennupiletid/odav">Tallinnast 44€</a>',0),['https://trip.ee/odavad-lennupiletid/odav'])
