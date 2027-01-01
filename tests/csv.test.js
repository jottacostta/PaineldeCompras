import assert from 'node:assert/strict';
import test from 'node:test';
import { csvEscape, exportRows, makeCsv } from '../src/engine.js';

test('CSV textual neutralizes prefixes even after whitespace/control characters', () => {
  for (const value of ['=1+1', '+1', '-123', '@A', '  =1+1', '\t@A', '\rtexto', '\ntexto', '\u200b=1', '＠A', '＝1', '＋1', '－1']) {
    assert.equal(csvEscape(value), '"' + "'" + value + '"');
  }
  assert.equal(csvEscape('Produto "A"; caixa'), '"Produto ""A""; caixa"');
  assert.equal(csvEscape('00312'), '"00312"');
  assert.equal(csvEscape(null), '""');
});

test('only numeric columns preserve valid negative values, not expressions', () => {
  for (const value of [-12, -4.5, '-12', '-1,5', '-0.5']) {
    assert.equal(csvEscape(value, true), '"' + value + '"');
  }
  for (const value of ['-1+1', '=2+2', '\t-1', '-1\n', '+2', '-1;=2']) {
    assert.equal(csvEscape(value, true), '"' + "'" + value + '"');
  }
  assert.equal(csvEscape('-12', false), '"\'-12"');
  assert.equal(csvEscape(0, true), '"0"');
});

test('makeCsv classifies fields by schema and keeps BOM and headers', () => {
  const csv = makeCsv([{
    loja: '@Loja',
    codigo: '-123',
    produto: '=1+1; "Caixa"',
    pasta: ' +PASTA',
    prioridade: 'P0',
    pedido: 1,
    estoqueLoja: -4,
    entradas: -0.5,
    saldoDeposito: 20,
    coberturaAtual: '-0.5',
    coberturaProjetada: '4.0',
    motivo: '\tMotivo',
    alertas: '＝ALERTA',
  }, {
    loja: 'Loja',
    codigo: '0012',
    produto: 'Produto',
    pasta: 'PASTA',
    prioridade: 'P0',
    pedido: '-1+1',
    estoqueLoja: '=1',
    entradas: -0.25,
    saldoDeposito: 2,
    coberturaAtual: '',
    coberturaProjetada: 2,
    motivo: '',
    alertas: '',
  }]);
  const lines = csv.split('\n');
  assert.equal(lines[0], '\uFEFF"Loja";"Código";"Produto";"Pasta";"Prioridade";"Quantidade para pedido";"Estoque loja";"Entradas consideradas";"Saldo depósito";"Cobertura atual (dias)";"Cobertura projetada (dias)";"Motivo";"Alertas"');
  assert.equal(lines[1], ['"\'@Loja"', '"\'-123"', '"\'=1+1; ""Caixa"""', '"\' +PASTA"', '"P0"', '"1"', '"-4"', '"-0.5"', '"20"', '"-0.5"', '"4.0"', '"\'\tMotivo"', '"\'＝ALERTA"'].join(';'));
  assert.equal(lines[2], ['"Loja"', '"0012"', '"Produto"', '"PASTA"', '"P0"', '"\'-1+1"', '"\'=1"', '"-0.25"', '"2"', '""', '"2"', '""', '""'].join(';'));
});

test('exportRows retains selected positive quantities and adjustments', () => {
  const product = { id: 'a', store: '05', code: '001', description: '=PRODUTO', paste: 'A',
    priority: 'P0', suggested: 2, storeStock: -4, inbound: 0, depotAvailable: 8, coverage: null,
    coverageAfterOrder: 2, reason: '@MOTIVO', warnings: ['@AVISO'] };
  const rows = exportRows([product, {...product, id:'b', code:'002'}, {...product, id:'c', code:'003'}],
    new Map([['a', 3], ['c', 0]]), new Set(['a','c']), 'ALL');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].codigo, '001');
  assert.equal(rows[0].pedido, 3);
  const csv=makeCsv(rows);
  assert(csv.includes('"05";"001";"\'=PRODUTO"'));
  assert(csv.includes(';"3";"-4";'));
  assert(csv.includes('"\'@MOTIVO";"\'@AVISO"'));
});
