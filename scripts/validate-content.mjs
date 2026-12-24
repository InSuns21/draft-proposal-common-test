import {loadContent} from './content.mjs';
const editions=await loadContent();
console.log('Validated '+editions.length+' edition(s), '+editions.length*4+' subject exams');

import {loadGuides} from './guides.mjs';
await loadGuides();
console.log('Validated four subject syllabuses and language policy');
