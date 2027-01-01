import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../public/data/data.json', import.meta.url), 'utf8'));
assert.match(data.personal.availability, /February 1, 2027/);
assert.equal(data.personal.location, 'Morocco');
assert.equal(Object.hasOwn(data.personal, 'phone'), false);
assert.equal(new Set(data.projects.map((project) => project.id)).size, data.projects.length);
for (const project of data.projects) {
  assert.match(project.github, /^https:\/\/github\.com\/mohssine0e\/[a-z0-9-]+$/i);
  assert.ok(project.kind && project.status && project.diagram, project.name);
  assert.ok(project.technologies.length >= 3 && project.features.length >= 3, project.name);
}
for (const technology of ['Java', 'Spring Boot', 'Docker', 'Kubernetes', 'RabbitMQ', 'Testcontainers', 'GitHub Actions']) {
  assert.ok(data.projects.some((project) => project.technologies.some((name) => name.includes(technology))), technology);
}
assert.equal(data.projects[0].github, 'https://github.com/mohssine0e/microPass');
assert.ok(data.projects.some((project) => project.name.includes('Kubepath') && project.description.includes('Nithin K Anil')));
assert.ok(data.certifications.some((certification) => certification.name.includes('Java SE 11')));
assert.ok(data.certifications.some((certification) => certification.name.includes('AI Foundations Associate')));
assert.doesNotMatch(JSON.stringify(data), /Terraform|Chakra UI|\bMSW\b|sub-5ms/);
console.log('Portfolio content checks passed: PFE dates, verified repo format, project filters, attribution, certifications and privacy.');
