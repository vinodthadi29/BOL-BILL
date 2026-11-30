import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse,warnings,balance} from '../src/engine.js'
const customers=[{id:'1',name:'Ramesh Kumar',nickname:'Ramesh'},{id:'2',name:'Ramesh Rao',nickname:'Ramesh'},{id:'3',name:'Sita',nickname:'Sita'}]
test('ambiguous names',()=>assert.equal(parse('Ramesh 200 credit',customers).choices.length,2))
test('batch',()=>assert.equal(parse('Ramesh Kumar 200 credit, Sita 150 credit',customers).entries.length,2))
test('context',()=>assert.equal(parse('he paid 100',customers,'1').entries[0].customer.id,'1'))
test('unclear amounts',()=>assert.ok(parse('Ramesh Kumar 100 200 credit',customers).error))
test('balance',()=>assert.equal(balance('1',[{customerId:'1',type:'credit',amount:100},{customerId:'1',type:'payment',amount:20}]),80))
test('overpayment',()=>assert.equal(warnings(parse('Sita paid 300',customers).entries,[]).length,1))
