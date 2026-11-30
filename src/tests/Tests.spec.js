import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

export const getUserDuration = new Trend('get_user', true);

export const options = {
  vus: 7, // inicia com 7 VUs
  thresholds: {
    get_user: ['p(90)<6800'], // 90% das respostas abaixo de 6800ms
    http_req_failed: ['rate<0.25'] // menos de 25% das requisições com erro
  },
  // RAMPA: total de 3,5 minutos (210s), máximo de 92 VUs
  stages: [
    { duration: '30s', target: 7 }, // começa com 7 VUs
    { duration: '40s', target: 40 }, // sobe para 40
    { duration: '40s', target: 92 }, // sobe para 92 (máximo)
    { duration: '60s', target: 92 }, // mantém 92
    { duration: '40s', target: 0 } // desce até 0
  ]
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

export default function () {
  const baseUrl = 'https://jsonplaceholder.typicode.com';
  const params = { headers: { 'Content-Type': 'application/json' } };
  const OK = 200;

  const res = http.get(`${baseUrl}/users/1`, params);

  getUserDuration.add(res.timings.duration);

  check(res, {
    'GET User - Status 200': () => res.status === OK,
    'GET User - retorna o usuario 1': () =>
      res.status === OK && res.json().id === 1
  });

  sleep(2);
}
