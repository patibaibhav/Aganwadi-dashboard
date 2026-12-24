import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, BarChart3, ChevronLeft, ChevronRight, Eye, Globe, Languages, Lock, Moon, Pause, Play, ShieldCheck, Sun, Users } from 'lucide-react';
import { Logo, Modal } from '../ui';
import { setPrefs, useUi } from '../store';
import { LoginPanel } from './Login';

type L = 'en' | 'or' | 'hi';
type Dict = Record<string, string>;

const D: Record<L, Dict> = {
  en: {
    brand: 'Integrated Anganwadi & Household Welfare', sub: 'Sundargarh district, Odisha · Pilot',
    nAbout: 'About', nMission: 'Mission', nHow: 'How it works', nImpact: 'Impact', nWho: 'Who it serves', login: 'Login',
    s1t: 'Every child counted. Every family reached.', s1d: 'One platform that links Anganwadi growth checks to verified welfare benefits at home.',
    s2t: 'From a growth check to timely action', s2d: 'Weight, height and attendance signals open a household assessment and a tracked case — nothing waits in a register.',
    s3t: 'Every department. One shared case.', s3d: 'Health, food, housing, water, pensions and rural development act on the same record, with clear owners and deadlines.',
    s4t: 'Benefits confirmed, not just reported.', s4d: 'A case closes only when the family or an independent checker confirms receipt — and sampled cases are audited.',
    cta1: 'Login to the platform', cta2: 'Learn more', pause: 'Pause slideshow', play: 'Play slideshow', prev: 'Previous slide', next: 'Next slide',
    aboutH: 'About the platform', aboutP1: 'The Integrated Anganwadi & Household Welfare Platform brings child growth monitoring, household assessment, scheme eligibility screening, cross-department action and independent verification into one shared workflow.',
    aboutP2: 'It is being piloted in Sundargarh district, Odisha. This first release is an interactive prototype built on fictional data to test the experience with Anganwadi workers, supervisors, officers and families.',
    missionH: 'Our mission', missionP: 'Make sure no eligible child or household is missed — and that every benefit that is reported delivered has actually reached the family.',
    m1t: 'Find the gap early', m1d: 'Growth and household signals surface children and families who may need support, before a small problem becomes a crisis.',
    m2t: 'Act together', m2d: 'One case, one timeline. Departments, supervisors and field workers see the same facts and know who must act next.',
    m3t: 'Verify the outcome', m3d: 'Delivery is only “reported” until the family or an independent checker confirms it. Disputes reopen the case.',
    howH: 'How it works', howP: 'A 13-step lifecycle keeps every case visible from the first signal to verified closure.',
    h1: 'Measure & assess', h1d: 'Anganwadi worker records growth and completes a short household assessment.',
    h2: 'Review', h2d: 'Lady Supervisor confirms the findings before they move on.',
    h3: 'Approve & route', h3d: 'CDPO approves and routes each gap to the right department.',
    h4: 'Allocate & decide', h4d: 'Department officers check eligibility, verify documents and decide.',
    h5: 'Deliver', h5d: 'The benefit or service is delivered and recorded.',
    h6: 'Confirm & audit', h6d: 'Family confirms receipt; sampled cases get an independent inspection.',
    impactH: 'Designed for impact', impactP: 'What the pilot is built to deliver. Figures describe the design of the system, not measured results.',
    i1: 'Role-based workspaces', i2: 'Departments on one record', i3: 'Lifecycle steps with deadlines', i4: 'Closure without confirmation',
    whoH: 'Who it serves', whoP: 'Each person gets a focused workspace and sees only what their role and area allow.',
    w1t: 'Families & children', w1d: 'A simple view of growth, benefits and next steps — with a clear way to say “I did not receive this”.',
    w2t: 'Field workers & supervisors', w2d: 'Anganwadi workers and Lady Supervisors: mobile-friendly tasks, assessments and visits.',
    w3t: 'Programme managers', w3d: 'CDPO, District Social Welfare Officer and Collector: coverage, quality, delays and escalations.',
    w4t: 'Departments & auditors', w4d: 'Nodal and field officers deliver; independent auditors inspect and record findings.',
    galH: 'From the field', g1: 'Growth monitoring at the centre', g2: 'Home visits and assessment', g3: 'Departments acting together', g4: 'Independent verification',
    prH: 'Built on clear principles', p1t: 'Privacy by design', p1d: 'Sensitive details are masked and shown only to those who need them.',
    p2t: 'Screening is not a decision', p2d: 'Results are simulated guidance. Only the responsible department decides eligibility.',
    p3t: 'Missing is not “ineligible”', p3d: 'Unknown information never counts against a family.',
    p4t: 'Accessible & multilingual', p4d: 'Larger text, high contrast, reduced motion, and English, Odia and Hindi.',
    ctaH: 'Ready to explore the prototype?', ctaP: 'Choose a role and step through the journey — from the first flag to a verified benefit.',
    foot: 'Prototype with fictional data only. No government system, Aadhaar service, Poshan Tracker API or messaging service is connected.',
    modalT: 'Login as…', lang: 'Language',
  },
  or: {
    brand: 'ସମନ୍ୱିତ ଅଙ୍ଗନୱାଡ଼ି ଓ ପରିବାର କଲ୍ୟାଣ', sub: 'ସୁନ୍ଦରଗଡ଼ ଜିଲ୍ଲା, ଓଡ଼ିଶା · ପାଇଲଟ୍',
    nAbout: 'ଆମ ବିଷୟରେ', nMission: 'ଲକ୍ଷ୍ୟ', nHow: 'କିପରି କାମ କରେ', nImpact: 'ପ୍ରଭାବ', nWho: 'କାହା ପାଇଁ', login: 'ଲଗଇନ୍',
    s1t: 'ପ୍ରତ୍ୟେକ ଶିଶୁ ଗଣିତ। ପ୍ରତ୍ୟେକ ପରିବାର ପାଖରେ।', s1d: 'ଅଙ୍ଗନୱାଡ଼ି ବୃଦ୍ଧି ଯାଞ୍ଚକୁ ଘରେ ପହଞ୍ଚିଥିବା ଯାଚିତ କଲ୍ୟାଣ ସୁବିଧା ସହ ଯୋଡ଼ୁଥିବା ଗୋଟିଏ ପ୍ଲାଟଫର୍ମ।',
    s2t: 'ବୃଦ୍ଧି ଯାଞ୍ଚରୁ ସମୟୋଚିତ ପଦକ୍ଷେପ ପର୍ଯ୍ୟନ୍ତ', s2d: 'ଓଜନ, ଉଚ୍ଚତା ଓ ଉପସ୍ଥିତି ସଙ୍କେତ ପରିବାର ମୂଲ୍ୟାଙ୍କନ ଓ ଟ୍ରାକ୍ ହେଉଥିବା ମାମଲା ଖୋଲେ — କିଛି ଖାତାରେ ଅଟକି ରହେ ନାହିଁ।',
    s3t: 'ସମସ୍ତ ବିଭାଗ। ଗୋଟିଏ ମାମଲା।', s3d: 'ସ୍ୱାସ୍ଥ୍ୟ, ଖାଦ୍ୟ, ଆବାସ, ଜଳ, ପେନସନ୍ ଓ ଗ୍ରାମ୍ୟ ଉନ୍ନୟନ ବିଭାଗ ଗୋଟିଏ ରେକର୍ଡରେ କାମ କରନ୍ତି — ସ୍ପଷ୍ଟ ଦାୟିତ୍ୱ ଓ ସମୟସୀମା ସହ।',
    s4t: 'ସୁବିଧା କେବଳ ଜଣାଯାଇନି, ନିଶ୍ଚିତ ହୋଇଛି।', s4d: 'ପରିବାର ବା ସ୍ୱତନ୍ତ୍ର ଯାଞ୍ଚକାରୀ ପ୍ରାପ୍ତି ନିଶ୍ଚିତ କଲେ ହିଁ ମାମଲା ବନ୍ଦ ହୁଏ — ନମୁନା ମାମଲାର ଅଡିଟ୍ ହୁଏ।',
    cta1: 'ପ୍ଲାଟଫର୍ମରେ ଲଗଇନ୍ କରନ୍ତୁ', cta2: 'ଅଧିକ ଜାଣନ୍ତୁ', pause: 'ସ୍ଲାଇଡ୍ ଶୋ ବନ୍ଦ କରନ୍ତୁ', play: 'ସ୍ଲାଇଡ୍ ଶୋ ଚଲାନ୍ତୁ', prev: 'ପୂର୍ବ ସ୍ଲାଇଡ୍', next: 'ପରବର୍ତ୍ତୀ ସ୍ଲାଇଡ୍',
    aboutH: 'ପ୍ଲାଟଫର୍ମ ବିଷୟରେ', aboutP1: 'ସମନ୍ୱିତ ଅଙ୍ଗନୱାଡ଼ି ଓ ପରିବାର କଲ୍ୟାଣ ପ୍ଲାଟଫର୍ମ ଶିଶୁ ବୃଦ୍ଧି ପର୍ଯ୍ୟବେକ୍ଷଣ, ପରିବାର ମୂଲ୍ୟାଙ୍କନ, ଯୋଜନା ଯୋଗ୍ୟତା ଯାଞ୍ଚ, ବିଭାଗୀୟ ପଦକ୍ଷେପ ଓ ସ୍ୱତନ୍ତ୍ର ଯାଞ୍ଚକୁ ଗୋଟିଏ କାର୍ଯ୍ୟଧାରାରେ ଆଣେ।',
    aboutP2: 'ଏହା ଓଡ଼ିଶାର ସୁନ୍ଦରଗଡ଼ ଜିଲ୍ଲାରେ ପାଇଲଟ୍ ହେଉଛି। ଏହି ପ୍ରଥମ ସଂସ୍କରଣ କାଳ୍ପନିକ ତଥ୍ୟ ଉପରେ ନିର୍ମିତ ଏକ ପ୍ରୋଟୋଟାଇପ୍, ଯାହା ଅଙ୍ଗନୱାଡ଼ି କର୍ମୀ, ସୁପରଭାଇଜର, ଅଧିକାରୀ ଓ ପରିବାର ସହ ଅନୁଭୂତି ପରୀକ୍ଷା କରେ।',
    missionH: 'ଆମର ଲକ୍ଷ୍ୟ', missionP: 'କୌଣସି ଯୋଗ୍ୟ ଶିଶୁ ବା ପରିବାର ଛାଡ଼ି ନଯାଉ — ଏବଂ ପହଞ୍ଚିଲା ବୋଲି ଜଣାଯାଇଥିବା ପ୍ରତ୍ୟେକ ସୁବିଧା ପ୍ରକୃତରେ ପରିବାରକୁ ମିଳୁ।',
    m1t: 'ଆରମ୍ଭରୁ ଅଭାବ ଚିହ୍ନଟ', m1d: 'ବୃଦ୍ଧି ଓ ପରିବାର ସଙ୍କେତ ସହାୟତା ଆବଶ୍ୟକ କରୁଥିବା ଶିଶୁ ଓ ପରିବାରଙ୍କୁ ସମୟରେ ଦେଖାଏ।',
    m2t: 'ମିଳିମିଶି କାମ', m2d: 'ଗୋଟିଏ ମାମଲା, ଗୋଟିଏ ସମୟରେଖା। ସମସ୍ତେ ସମାନ ତଥ୍ୟ ଦେଖନ୍ତି ଓ ଜାଣନ୍ତି ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ କାହାର।',
    m3t: 'ଫଳାଫଳ ଯାଞ୍ଚ', m3d: 'ପରିବାର ବା ସ୍ୱତନ୍ତ୍ର ଯାଞ୍ଚକାରୀ ନିଶ୍ଚିତ କରିବା ପର୍ଯ୍ୟନ୍ତ ବିତରଣ କେବଳ “ରିପୋର୍ଟ” ହୋଇଥାଏ। ଅଭିଯୋଗ ହେଲେ ମାମଲା ପୁନଃ ଖୋଲେ।',
    howH: 'କିପରି କାମ କରେ', howP: '୧୩ ପଦକ୍ଷେପର ଜୀବନଚକ୍ର ପ୍ରତ୍ୟେକ ମାମଲାକୁ ପ୍ରଥମ ସଙ୍କେତରୁ ଯାଞ୍ଚିତ ସମାପ୍ତି ପର୍ଯ୍ୟନ୍ତ ଦୃଶ୍ୟମାନ ରଖେ।',
    h1: 'ମାପ ଓ ମୂଲ୍ୟାଙ୍କନ', h1d: 'ଅଙ୍ଗନୱାଡ଼ି କର୍ମୀ ବୃଦ୍ଧି ରେକର୍ଡ କରି ଛୋଟ ପରିବାର ମୂଲ୍ୟାଙ୍କନ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତି।',
    h2: 'ସମୀକ୍ଷା', h2d: 'ମହିଳା ସୁପରଭାଇଜର ଆଗକୁ ଯିବା ପୂର୍ବରୁ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତି।',
    h3: 'ଅନୁମୋଦନ ଓ ପଠାଇବା', h3d: 'ସିଡିପିଓ ପ୍ରତ୍ୟେକ ଅଭାବକୁ ଠିକ୍ ବିଭାଗକୁ ଅନୁମୋଦନ କରି ପଠାନ୍ତି।',
    h4: 'ଦାୟିତ୍ୱ ଓ ନିଷ୍ପତ୍ତି', h4d: 'ବିଭାଗୀୟ ଅଧିକାରୀ ଯୋଗ୍ୟତା ଯାଞ୍ଚ, ଦଲିଲ ଯାଞ୍ଚ ଓ ନିଷ୍ପତ୍ତି କରନ୍ତି।',
    h5: 'ବିତରଣ', h5d: 'ସୁବିଧା ବା ସେବା ପହଞ୍ଚାଇ ରେକର୍ଡ କରାଯାଏ।',
    h6: 'ନିଶ୍ଚିତ ଓ ଅଡିଟ୍', h6d: 'ପରିବାର ପ୍ରାପ୍ତି ନିଶ୍ଚିତ କରନ୍ତି; ନମୁନା ମାମଲାର ସ୍ୱତନ୍ତ୍ର ଯାଞ୍ଚ ହୁଏ।',
    impactH: 'ପ୍ରଭାବ ପାଇଁ ନିର୍ମିତ', impactP: 'ପାଇଲଟ୍ ଯାହା ଦେବା ପାଇଁ ନିର୍ମିତ। ଏହି ସଂଖ୍ୟା ସିଷ୍ଟମର ଡିଜାଇନ୍ ବର୍ଣ୍ଣନା କରେ, ମାପିତ ଫଳାଫଳ ନୁହେଁ।',
    i1: 'ଭୂମିକା ଆଧାରିତ କାର୍ଯ୍ୟକ୍ଷେତ୍ର', i2: 'ଗୋଟିଏ ରେକର୍ଡରେ ବିଭାଗ', i3: 'ସମୟସୀମା ସହ ଜୀବନଚକ୍ର ପଦକ୍ଷେପ', i4: 'ନିଶ୍ଚିତକରଣ ବିନା ବନ୍ଦ',
    whoH: 'କାହା ପାଇଁ', whoP: 'ପ୍ରତ୍ୟେକ ବ୍ୟକ୍ତି ନିଜ ଭୂମିକା ଓ ଅଞ୍ଚଳ ଅନୁସାରେ କେବଳ ଆବଶ୍ୟକ ତଥ୍ୟ ଦେଖନ୍ତି।',
    w1t: 'ପରିବାର ଓ ଶିଶୁ', w1d: 'ବୃଦ୍ଧି, ସୁବିଧା ଓ ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପର ସରଳ ଦୃଶ୍ୟ — “ମୁଁ ପାଇନି” କହିବାର ସ୍ପଷ୍ଟ ଉପାୟ ସହ।',
    w2t: 'କ୍ଷେତ୍ର କର୍ମୀ ଓ ସୁପରଭାଇଜର', w2d: 'ଅଙ୍ଗନୱାଡ଼ି କର୍ମୀ ଓ ମହିଳା ସୁପରଭାଇଜର: ମୋବାଇଲ୍‌ରେ କାର୍ଯ୍ୟ, ମୂଲ୍ୟାଙ୍କନ ଓ ପରିଦର୍ଶନ।',
    w3t: 'କାର୍ଯ୍ୟକ୍ରମ ପରିଚାଳକ', w3d: 'ସିଡିପିଓ, ଜିଲ୍ଲା ସମାଜ କଲ୍ୟାଣ ଅଧିକାରୀ ଓ କଲେକ୍ଟର: କଭରେଜ୍, ଗୁଣବତ୍ତା, ବିଳମ୍ବ ଓ ଉଚ୍ଚସ୍ତରକୁ ପଠାଯାଇଥିବା ମାମଲା।',
    w4t: 'ବିଭାଗ ଓ ଅଡିଟର', w4d: 'ନୋଡାଲ୍ ଓ କ୍ଷେତ୍ର ଅଧିକାରୀ ବିତରଣ କରନ୍ତି; ସ୍ୱତନ୍ତ୍ର ଅଡିଟର ଯାଞ୍ଚ କରି ଫଳାଫଳ ଲେଖନ୍ତି।',
    galH: 'କ୍ଷେତ୍ରରୁ', g1: 'କେନ୍ଦ୍ରରେ ବୃଦ୍ଧି ପର୍ଯ୍ୟବେକ୍ଷଣ', g2: 'ଘର ପରିଦର୍ଶନ ଓ ମୂଲ୍ୟାଙ୍କନ', g3: 'ମିଳିମିଶି କାମ କରୁଥିବା ବିଭାଗ', g4: 'ସ୍ୱତନ୍ତ୍ର ଯାଞ୍ଚ',
    prH: 'ସ୍ପଷ୍ଟ ନୀତି ଉପରେ ନିର୍ମିତ', p1t: 'ଗୋପନୀୟତା ପ୍ରଥମ', p1d: 'ସମ୍ବେଦନଶୀଳ ତଥ୍ୟ ଲୁଚାଯାଏ ଏବଂ କେବଳ ଆବଶ୍ୟକ ବ୍ୟକ୍ତିଙ୍କୁ ଦେଖାଯାଏ।',
    p2t: 'ଯାଞ୍ଚ ନିଷ୍ପତ୍ତି ନୁହେଁ', p2d: 'ଫଳାଫଳ ଅନୁକରଣ ଭିତ୍ତିକ ମାର୍ଗଦର୍ଶନ। ଯୋଗ୍ୟତା କେବଳ ଦାୟିତ୍ୱପ୍ରାପ୍ତ ବିଭାଗ ସ୍ଥିର କରେ।',
    p3t: 'ଅଜଣା ମାନେ “ଅଯୋଗ୍ୟ” ନୁହେଁ', p3d: 'ଅଜଣା ତଥ୍ୟ କେବେ ପରିବାର ବିରୁଦ୍ଧରେ ଗଣାଯାଏ ନାହିଁ।',
    p4t: 'ସୁଲଭ ଓ ବହୁଭାଷୀ', p4d: 'ବଡ଼ ଅକ୍ଷର, ଉଚ୍ଚ କଣ୍ଟ୍ରାଷ୍ଟ, କମ୍ ଗତି, ଏବଂ ଇଂରାଜୀ, ଓଡ଼ିଆ ଓ ହିନ୍ଦୀ।',
    ctaH: 'ପ୍ରୋଟୋଟାଇପ୍ ଦେଖିବାକୁ ପ୍ରସ୍ତୁତ?', ctaP: 'ଗୋଟିଏ ଭୂମିକା ବାଛନ୍ତୁ ଓ ପ୍ରଥମ ସଙ୍କେତରୁ ଯାଞ୍ଚିତ ସୁବିଧା ପର୍ଯ୍ୟନ୍ତ ଯାତ୍ରା ଦେଖନ୍ତୁ।',
    foot: 'କେବଳ କାଳ୍ପନିକ ତଥ୍ୟ ସହ ପ୍ରୋଟୋଟାଇପ୍। କୌଣସି ସରକାରୀ ସିଷ୍ଟମ୍, ଆଧାର ସେବା, ପୋଷଣ ଟ୍ରାକର୍ API ବା ମେସେଜିଂ ସେବା ଯୋଡ଼ା ହୋଇନାହିଁ।',
    modalT: 'ଭାବରେ ଲଗଇନ୍…', lang: 'ଭାଷା',
  },
  hi: {
    brand: 'एकीकृत आंगनवाड़ी एवं परिवार कल्याण', sub: 'सुंदरगढ़ जिला, ओडिशा · पायलट',
    nAbout: 'परिचय', nMission: 'उद्देश्य', nHow: 'कैसे काम करता है', nImpact: 'प्रभाव', nWho: 'किसके लिए', login: 'लॉगिन',
    s1t: 'हर बच्चा गिना गया। हर परिवार तक पहुँच।', s1d: 'एक ऐसा प्लेटफ़ॉर्म जो आंगनवाड़ी वृद्धि जाँच को घर तक पहुँचे सत्यापित कल्याण लाभों से जोड़ता है।',
    s2t: 'वृद्धि जाँच से समय पर कार्रवाई तक', s2d: 'वज़न, लंबाई और उपस्थिति के संकेत परिवार मूल्यांकन और ट्रैक किया जाने वाला मामला खोलते हैं — कुछ भी रजिस्टर में नहीं अटकता।',
    s3t: 'सभी विभाग। एक साझा मामला।', s3d: 'स्वास्थ्य, खाद्य, आवास, जल, पेंशन और ग्रामीण विकास विभाग एक ही रिकॉर्ड पर काम करते हैं — स्पष्ट ज़िम्मेदारी और समय-सीमा के साथ।',
    s4t: 'लाभ की पुष्टि, सिर्फ़ रिपोर्ट नहीं।', s4d: 'मामला तभी बंद होता है जब परिवार या स्वतंत्र जाँचकर्ता प्राप्ति की पुष्टि करे — और चुने गए मामलों का ऑडिट होता है।',
    cta1: 'प्लेटफ़ॉर्म में लॉगिन करें', cta2: 'और जानें', pause: 'स्लाइडशो रोकें', play: 'स्लाइडशो चलाएँ', prev: 'पिछली स्लाइड', next: 'अगली स्लाइड',
    aboutH: 'प्लेटफ़ॉर्म के बारे में', aboutP1: 'एकीकृत आंगनवाड़ी एवं परिवार कल्याण प्लेटफ़ॉर्म बच्चों की वृद्धि निगरानी, परिवार मूल्यांकन, योजना पात्रता जाँच, विभागीय कार्रवाई और स्वतंत्र सत्यापन को एक साझा कार्यप्रवाह में लाता है।',
    aboutP2: 'इसका पायलट ओडिशा के सुंदरगढ़ जिले में हो रहा है। यह पहला संस्करण काल्पनिक डेटा पर बना इंटरैक्टिव प्रोटोटाइप है, जो आंगनवाड़ी कार्यकर्ताओं, पर्यवेक्षकों, अधिकारियों और परिवारों के साथ अनुभव को परखता है।',
    missionH: 'हमारा उद्देश्य', missionP: 'कोई भी पात्र बच्चा या परिवार छूटे नहीं — और जो लाभ पहुँचा हुआ बताया जाए, वह सचमुच परिवार तक पहुँचे।',
    m1t: 'कमी जल्दी पहचानें', m1d: 'वृद्धि और परिवार के संकेत उन बच्चों और परिवारों को सामने लाते हैं जिन्हें सहायता चाहिए, समस्या बड़ी होने से पहले।',
    m2t: 'मिलकर कार्रवाई', m2d: 'एक मामला, एक समय-रेखा। सभी एक ही तथ्य देखते हैं और जानते हैं कि अगला कदम किसका है।',
    m3t: 'परिणाम का सत्यापन', m3d: 'जब तक परिवार या स्वतंत्र जाँचकर्ता पुष्टि न करे, वितरण केवल “रिपोर्टेड” रहता है। विवाद होने पर मामला फिर खुलता है।',
    howH: 'कैसे काम करता है', howP: '13 चरणों का जीवनचक्र हर मामले को पहले संकेत से सत्यापित समापन तक दिखाई देता रखता है।',
    h1: 'माप एवं मूल्यांकन', h1d: 'आंगनवाड़ी कार्यकर्ता वृद्धि दर्ज करती हैं और छोटा परिवार मूल्यांकन पूरा करती हैं।',
    h2: 'समीक्षा', h2d: 'महिला पर्यवेक्षक आगे बढ़ने से पहले निष्कर्षों की पुष्टि करती हैं।',
    h3: 'स्वीकृति एवं प्रेषण', h3d: 'सीडीपीओ हर कमी को स्वीकृत कर सही विभाग को भेजते हैं।',
    h4: 'आवंटन एवं निर्णय', h4d: 'विभागीय अधिकारी पात्रता जाँचते हैं, दस्तावेज़ सत्यापित करते हैं और निर्णय लेते हैं।',
    h5: 'वितरण', h5d: 'लाभ या सेवा पहुँचाई जाती है और दर्ज की जाती है।',
    h6: 'पुष्टि एवं ऑडिट', h6d: 'परिवार प्राप्ति की पुष्टि करता है; चुने गए मामलों का स्वतंत्र निरीक्षण होता है।',
    impactH: 'प्रभाव के लिए बनाया गया', impactP: 'पायलट जो देने के लिए बना है। ये संख्याएँ प्रणाली की रूपरेखा बताती हैं, मापे गए परिणाम नहीं।',
    i1: 'भूमिका-आधारित कार्यक्षेत्र', i2: 'एक रिकॉर्ड पर विभाग', i3: 'समय-सीमा सहित जीवनचक्र चरण', i4: 'पुष्टि के बिना समापन',
    whoH: 'किसके लिए', whoP: 'हर व्यक्ति को केंद्रित कार्यक्षेत्र मिलता है और वह केवल वही देखता है जो उसकी भूमिका और क्षेत्र की अनुमति देते हैं।',
    w1t: 'परिवार एवं बच्चे', w1d: 'वृद्धि, लाभ और अगले कदम की सरल झलक — “मुझे नहीं मिला” कहने के स्पष्ट तरीके के साथ।',
    w2t: 'फ़ील्ड कार्यकर्ता एवं पर्यवेक्षक', w2d: 'आंगनवाड़ी कार्यकर्ता और महिला पर्यवेक्षक: मोबाइल-अनुकूल कार्य, मूल्यांकन और भ्रमण।',
    w3t: 'कार्यक्रम प्रबंधक', w3d: 'सीडीपीओ, जिला समाज कल्याण अधिकारी और कलेक्टर: कवरेज, गुणवत्ता, देरी और एस्केलेशन।',
    w4t: 'विभाग एवं ऑडिटर', w4d: 'नोडल और फ़ील्ड अधिकारी वितरण करते हैं; स्वतंत्र ऑडिटर निरीक्षण कर निष्कर्ष दर्ज करते हैं।',
    galH: 'क्षेत्र से', g1: 'केंद्र पर वृद्धि निगरानी', g2: 'गृह भ्रमण एवं मूल्यांकन', g3: 'मिलकर काम करते विभाग', g4: 'स्वतंत्र सत्यापन',
    prH: 'स्पष्ट सिद्धांतों पर आधारित', p1t: 'डिज़ाइन से गोपनीयता', p1d: 'संवेदनशील विवरण छिपाए जाते हैं और केवल ज़रूरतमंद को दिखते हैं।',
    p2t: 'जाँच निर्णय नहीं है', p2d: 'परिणाम अनुकरण-आधारित मार्गदर्शन हैं। पात्रता का निर्णय केवल संबंधित विभाग करता है।',
    p3t: 'अज्ञात का अर्थ “अपात्र” नहीं', p3d: 'अज्ञात जानकारी कभी परिवार के विरुद्ध नहीं गिनी जाती।',
    p4t: 'सुलभ एवं बहुभाषी', p4d: 'बड़े अक्षर, उच्च कंट्रास्ट, कम गति, तथा अंग्रेज़ी, ओड़िया और हिन्दी।',
    ctaH: 'प्रोटोटाइप देखने के लिए तैयार?', ctaP: 'एक भूमिका चुनें और पहले संकेत से सत्यापित लाभ तक की यात्रा देखें।',
    foot: 'केवल काल्पनिक डेटा वाला प्रोटोटाइप। कोई सरकारी प्रणाली, आधार सेवा, पोषण ट्रैकर API या संदेश सेवा जुड़ी नहीं है।',
    modalT: 'इस रूप में लॉगिन करें…', lang: 'भाषा',
  },
};

/* ---------- illustrated scenes (inline SVG, no external images) ---------- */
const Defs = ({ id }: { id: string }) => (
  <defs>
    <filter id={`gr${id}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0" /></filter>
    <filter id={`bl${id}`}><feGaussianBlur stdDeviation="14" /></filter>
    <filter id={`sb${id}`}><feGaussianBlur stdDeviation="3" /></filter>
    <radialGradient id={`vg${id}`} cx=".6" cy=".45" r=".8"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></radialGradient>
  </defs>
);
const Finish = ({ id }: { id: string }) => (<><rect width="1200" height="600" fill={`url(#vg${id})`} /><rect width="1200" height="600" filter={`url(#gr${id})`} opacity=".18" /></>);
type PP = { x: number; y: number; s?: number; skin?: string; top?: string; bottom?: string; hair?: string; sari?: boolean; arm?: 'down' | 'up' | 'hold'; dir?: 1 | -1 };
const Person = ({ x, y, s = 1, skin = '#C68E64', top = '#2F6FEB', bottom = '#243049', hair = '#1b1410', sari = false, arm = 'down', dir = 1 }: PP) => (
  <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
    <ellipse cx="0" cy="118" rx="38" ry="7" fill="#000" opacity=".22" />
    {sari ? <path d="M-26 40 Q-34 118 -30 116 L30 116 Q34 118 26 40Z" fill={bottom} /> : <><rect x="-17" y="70" width="14" height="46" rx="6" fill={bottom} /><rect x="3" y="70" width="14" height="46" rx="6" fill={bottom} /></>}
    <path d="M-24 18 Q-26 8 -14 6 L14 6 Q26 8 24 18 L26 76 L-26 76Z" fill={top} />
    {sari && <path d="M-24 18 L24 76 L26 60 L-10 8Z" fill={bottom} opacity=".85" />}
    {arm === 'down' && <><rect x="-32" y="14" width="10" height="46" rx="5" fill={skin} transform="rotate(5 -27 14)" /><rect x="22" y="14" width="10" height="46" rx="5" fill={skin} transform="rotate(-5 27 14)" /></>}
    {arm === 'up' && <><rect x="-32" y="14" width="10" height="46" rx="5" fill={skin} transform="rotate(5 -27 14)" /><rect x="24" y="-26" width="10" height="46" rx="5" fill={skin} transform="rotate(-20 28 18)" /></>}
    {arm === 'hold' && <><rect x="-30" y="22" width="10" height="38" rx="5" fill={skin} transform="rotate(-50 -25 22)" /><rect x="20" y="22" width="10" height="38" rx="5" fill={skin} transform="rotate(50 25 22)" /></>}
    <rect x="-5" y="-4" width="10" height="12" rx="4" fill={skin} />
    <ellipse cx="0" cy="-16" rx="14" ry="16" fill={skin} />
    <path d="M-15 -18 Q-14 -36 0 -36 Q15 -36 15 -18 Q8 -28 -2 -26 Q-10 -24 -15 -18Z" fill={hair} />
    <circle cx="-5" cy="-15" r="1.6" fill="#1b1410" /><circle cx="5" cy="-15" r="1.6" fill="#1b1410" /><path d="M-4 -8 Q0 -5 4 -8" stroke="#7a3b2a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </g>
);
const Tree = ({ x, y, s = 1, c = '#2F7D4B' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-6" y="0" width="12" height="90" fill="#5A3D26" /><circle cx="0" cy="-10" r="52" fill={c} /><circle cx="-34" cy="14" r="36" fill={c} opacity=".92" /><circle cx="34" cy="10" r="38" fill={c} opacity=".95" /><circle cx="-10" cy="-34" r="28" fill="#fff" opacity=".08" /></g>
);
function Slide1() {
  const id = 'a';
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Defs id={id} />
      <defs><linearGradient id="s1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b6fd8" /><stop offset=".55" stopColor="#f6b88a" /><stop offset="1" stopColor="#ffd9a8" /></linearGradient><radialGradient id="sun1"><stop offset="0" stopColor="#fff6d6" /><stop offset=".35" stopColor="#ffd37a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb55a" stopOpacity="0" /></radialGradient></defs>
      <rect width="1200" height="600" fill="url(#s1)" /><circle cx="900" cy="270" r="230" fill="url(#sun1)" />
      <path d="M0 360 Q180 290 360 345 T720 330 T1200 340 V600H0Z" fill="#6b8f8a" opacity=".55" filter={`url(#sb${id})`} />
      <path d="M0 400 Q260 340 520 395 T1200 380 V600H0Z" fill="#3f7a58" />
      <rect y="470" width="1200" height="130" fill="#C9A06A" /><path d="M0 470 Q300 455 600 470 T1200 465" fill="none" stroke="#b58a56" strokeWidth="6" opacity=".6" />
      <Tree x={110} y={255} s={1.5} c="#2D7048" /><Tree x={1110} y={285} s={1.2} c="#2D7048" />
      <g transform="translate(560 232)">
        <rect x="0" y="48" width="430" height="194" fill="#F7E6C4" /><rect x="0" y="48" width="430" height="194" fill="#fff" opacity=".06" />
        <path d="M-22 54 L215 -38 L452 54Z" fill="#C5472B" /><path d="M-22 54 L215 -38 L452 54 L430 54 L215 -22 L0 54Z" fill="#E2603E" />
        <rect x="170" y="128" width="90" height="114" rx="6" fill="#1D4ED8" /><rect x="214" y="132" width="2" height="110" fill="#0f2f8f" />
        <rect x="36" y="108" width="82" height="66" rx="5" fill="#BFD8FF" /><rect x="312" y="108" width="82" height="66" rx="5" fill="#BFD8FF" /><path d="M36 141h82M77 108v66M312 141h82M353 108v66" stroke="#fff" strokeWidth="3" />
        <g transform="translate(18 188)"><rect width="394" height="54" fill="#FFD27A" opacity=".55" /><circle cx="50" cy="26" r="15" fill="#E4572E" /><rect x="90" y="12" width="28" height="28" rx="5" fill="#2F6FEB" /><path d="M150 40 L170 8 L190 40Z" fill="#1E9E5A" /><circle cx="236" cy="24" r="16" fill="#F5A524" /><rect x="280" y="10" width="34" height="30" rx="8" fill="#7C5CE6" /><path d="M340 40 L356 10 L372 40Z" fill="#E4572E" /></g>
        <circle cx="215" cy="12" r="20" fill="#fff" /><path d="M204 12h22M215 1v22" stroke="#1D4ED8" strokeWidth="5" />
        <rect x="402" y="-40" width="4" height="90" fill="#5A3D26" /><path d="M406 -40 h44 v26 h-44z" fill="#F5A524" />
      </g>
      <Person x={470} y={390} s={1.55} sari top="#C8423B" bottom="#2E8B57" skin="#B97B55" arm="up" />
      <Person x={600} y={470} s={.8} top="#F5A524" bottom="#3a4a8a" skin="#C68E64" arm="up" />
      <Person x={700} y={478} s={.7} top="#7C5CE6" bottom="#2f3f5f" skin="#B9805A" />
      <Person x={830} y={472} s={.78} top="#1E9E5A" bottom="#3a4a8a" skin="#C68E64" arm="up" dir={-1} />
      <Person x={950} y={482} s={.68} top="#E4572E" bottom="#2f3f5f" skin="#B9805A" />
      <Finish id={id} />
    </svg>
  );
}
function Slide2() {
  const id = 'b';
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Defs id={id} />
      <defs><linearGradient id="s2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F6E7CF" /><stop offset="1" stopColor="#E9C79B" /></linearGradient><linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      <rect width="1200" height="600" fill="url(#s2)" /><rect y="470" width="1200" height="130" fill="#B58557" /><path d="M0 470H1200" stroke="#8d6238" strokeWidth="4" />
      <g transform="translate(120 80)"><rect width="260" height="230" rx="8" fill="#8FC2F5" /><rect width="260" height="230" rx="8" fill="none" stroke="#fff" strokeWidth="10" /><path d="M130 0V230M0 115H260" stroke="#fff" strokeWidth="8" /><circle cx="190" cy="60" r="26" fill="#FFE9A8" /></g>
      <path d="M120 310 L380 310 L620 600 L220 600Z" fill="url(#beam)" opacity=".5" />
      <g transform="translate(640 70)"><rect width="150" height="400" rx="10" fill="#fff" /><rect width="150" height="400" rx="10" fill="none" stroke="#D3B28A" strokeWidth="6" />{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => <g key={i}><rect x="0" y={30 + i * 36} width={i % 2 ? 34 : 56} height="3" fill="#475467" /><text x="66" y={36 + i * 36} fontSize="13" fill="#475467">{130 - i * 10}</text></g>)}<rect x="0" y="238" width="150" height="4" fill="#E4572E" /></g>
      <g transform="translate(880 120)"><rect width="230" height="150" rx="10" fill="#fff" /><path d="M20 120 C60 110 80 80 115 70 S180 40 210 26" stroke="#1D4ED8" strokeWidth="5" fill="none" /><path d="M20 128 C60 124 90 104 125 96 S180 74 210 62" stroke="#E4572E" strokeWidth="4" fill="none" strokeDasharray="3 8" /><text x="20" y="28" fontSize="15" fontWeight="700" fill="#111827">Growth chart</text></g>
      <Person x={716} y={360} s={1.25} top="#F5A524" bottom="#3a4a8a" skin="#C68E64" />
      <Person x={560} y={350} s={1.7} sari top="#C8423B" bottom="#2E8B57" skin="#B97B55" arm="hold" />
      <g transform="translate(588 392) rotate(-8)"><rect width="46" height="60" rx="4" fill="#F7F3EA" stroke="#9aa3b2" /><path d="M8 14h30M8 26h30M8 38h22" stroke="#1D4ED8" strokeWidth="3" /></g>
      <Finish id={id} />
    </svg>
  );
}
function Slide3() {
  const id = 'c';
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Defs id={id} />
      <defs><linearGradient id="s3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DCE6F7" /><stop offset="1" stopColor="#B9C9E6" /></linearGradient></defs>
      <rect width="1200" height="600" fill="url(#s3)" /><rect y="440" width="1200" height="160" fill="#8C9BB8" />
      <g transform="translate(90 70)"><rect width="1020" height="300" rx="10" fill="#C7DAF5" /><rect width="1020" height="300" rx="10" fill="none" stroke="#fff" strokeWidth="10" />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${i * 204} 0V300`} stroke="#fff" strokeWidth="6" />)}<g fill="#7da1d6" opacity=".7"><rect x="30" y="170" width="70" height="130" /><rect x="110" y="120" width="60" height="180" /><rect x="260" y="150" width="80" height="150" /><rect x="360" y="90" width="64" height="210" /><rect x="520" y="140" width="90" height="160" /><rect x="660" y="110" width="70" height="190" /><rect x="800" y="160" width="80" height="140" /></g></g>
      <rect x="240" y="400" width="720" height="26" rx="8" fill="#6B4A2F" /><rect x="260" y="426" width="14" height="110" fill="#4a331f" /><rect x="926" y="426" width="14" height="110" fill="#4a331f" />
      <Person x={330} y={300} s={1.2} top="#1D4ED8" bottom="#243049" skin="#C68E64" arm="hold" />
      <Person x={470} y={296} s={1.25} sari top="#E4A52E" bottom="#8F3B7A" skin="#B97B55" />
      <Person x={610} y={300} s={1.2} top="#1E9E5A" bottom="#243049" skin="#B9805A" arm="up" />
      <Person x={750} y={296} s={1.25} top="#F4F6FA" bottom="#243049" skin="#C68E64" />
      <Person x={890} y={300} s={1.2} sari top="#3B5BDB" bottom="#C8423B" skin="#B97B55" arm="hold" dir={-1} />
      <g transform="translate(540 362)"><rect width="120" height="44" rx="6" fill="#2b3447" transform="skewX(-6)" /><rect x="8" y="6" width="104" height="30" fill="#8FB0FF" transform="skewX(-6)" /></g>
      <g transform="translate(360 376)"><rect width="70" height="14" fill="#fff" /><rect y="-8" width="70" height="14" fill="#F7F3EA" /></g>
      <g transform="translate(790 372)"><rect width="64" height="12" fill="#fff" /><rect y="-8" width="64" height="12" fill="#EFE8D6" /></g>
      <Finish id={id} />
    </svg>
  );
}
function Slide4() {
  const id = 'd';
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Defs id={id} />
      <defs><linearGradient id="s4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FB6F2" /><stop offset="1" stopColor="#FCE2B6" /></linearGradient></defs>
      <rect width="1200" height="600" fill="url(#s4)" /><circle cx="180" cy="120" r="48" fill="#FFF4C7" /><circle cx="180" cy="120" r="120" fill="#FFF4C7" opacity=".25" filter={`url(#bl${id})`} />
      <path d="M0 400 Q300 340 640 390 T1200 370 V600H0Z" fill="#4C8A5E" /><rect y="480" width="1200" height="120" fill="#C9A06A" />
      <Tree x={90} y={290} s={1.3} c="#2D7048" />
      <g transform="translate(600 150)"><rect width="520" height="340" fill="#F2DDB8" /><path d="M-30 20 L260 -90 L550 20Z" fill="#B7452B" /><path d="M-30 20 L260 -90 L550 20 L520 20 L260 -66 L0 20Z" fill="#D9603F" />
        <rect x="60" y="120" width="110" height="130" rx="4" fill="#BFD8FF" /><path d="M115 120V250M60 185H170" stroke="#fff" strokeWidth="5" /><rect x="360" y="120" width="110" height="130" rx="4" fill="#BFD8FF" /><path d="M415 120V250M360 185H470" stroke="#fff" strokeWidth="5" />
        <rect x="205" y="140" width="110" height="200" rx="6" fill="#6B4A2F" /><rect x="214" y="150" width="92" height="190" rx="4" fill="#8a6038" /><circle cx="296" cy="248" r="5" fill="#F5A524" />
        <rect x="80" y="288" width="60" height="52" fill="#3f7a58" opacity=".9" /></g>
      <Person x={470} y={372} s={1.55} sari top="#E4A52E" bottom="#8F3B7A" skin="#B97B55" arm="hold" />
      <Person x={560} y={450} s={.8} top="#1E9E5A" bottom="#3a4a8a" skin="#C68E64" arm="up" />
      <Person x={330} y={378} s={1.55} top="#2F6FEB" bottom="#243049" skin="#C68E64" arm="hold" dir={1} />
      <g transform="translate(368 376) rotate(-6)"><rect width="58" height="40" rx="6" fill="#fff" /><path d="M10 22 L22 32 L46 10" fill="none" stroke="#15803D" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>
      <g transform="translate(980 230)"><circle r="46" fill="#15803D" /><path d="M-20 2 L-6 16 L22 -14" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></g>
      <Finish id={id} />
    </svg>
  );
}
const SLIDES = [Slide1, Slide2, Slide3, Slide4];
/** Real photo (public/images/hero-N.jpg) over the illustration; hides itself if the file is missing. */
function Pic({ n }: { n: number }) {
  const S = SLIDES[n]; const [ok, setOk] = useState(true);
  return <>{<S />}{ok && <img className="lp-photo" src={`images/hero-${n + 1}.jpg`} alt="" loading="lazy" onError={() => setOk(false)} />}</>;
}

function Carousel({ t }: { t: Dict }) {
  const ui = useUi(); const [i, setI] = useState(0); const [playing, setPlaying] = useState(true); const hover = useRef(false);
  const reduce = ui.prefs.motion || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { if (!playing || reduce) return; const id = setInterval(() => { if (!hover.current) setI(n => (n + 1) % SLIDES.length); }, 6000); return () => clearInterval(id); }, [playing, reduce]);
  const go = (n: number) => setI((n + SLIDES.length) % SLIDES.length);
  return (
    <section className="lp-hero" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <div className="lp-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {SLIDES.map((_, n) => (
          <div className="lp-slide" key={n} role="group" aria-roledescription="slide" aria-label={`${n + 1} / ${SLIDES.length}`} aria-hidden={n !== i}>
            <Pic n={n} />
            <div className="lp-scrim" />
            <div className="lp-copy">
              <h1 key={i === n ? 'on' : 'off'} className={i === n ? 'in' : ''}>{t[`s${n + 1}t`]}</h1>
              <p>{t[`s${n + 1}d`]}</p>
            </div>
          </div>))}
      </div>
      <div className="lp-ctl">
        <button className="lp-ic" onClick={() => go(i - 1)} aria-label={t.prev}><ChevronLeft size={20} /></button>
        <div className="lp-dots" role="tablist">{SLIDES.map((_, n) => <button key={n} role="tab" aria-selected={n === i} aria-label={`${n + 1}`} className={n === i ? 'on' : ''} onClick={() => setI(n)} />)}</div>
        <button className="lp-ic" onClick={() => go(i + 1)} aria-label={t.next}><ChevronRight size={20} /></button>
        <button className="lp-ic" onClick={() => setPlaying(p => !p)} aria-label={playing ? t.pause : t.play}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
      </div>
    </section>
  );
}

const Reveal = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => {
  const ref = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  useEffect(() => { const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') { setOn(true); return; } const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: .12 }); o.observe(el); return () => o.disconnect(); }, []);
  return <div ref={ref} className={`reveal ${on ? 'in' : ''} ${className}`}>{children}</div>;
};

export default function Landing({ openLogin = false }: { openLogin?: boolean }) {
  const ui = useUi(); const nav = useNavigate(); const lang = ui.prefs.lang as L; const t = D[lang] ?? D.en;
  const [open, setOpen] = useState(openLogin);
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: ui.prefs.motion ? 'auto' : 'smooth', block: 'start' });
  const close = () => { setOpen(false); if (openLogin) nav('/welcome', { replace: true }); };
  const steps = [1, 2, 3, 4, 5, 6];
  return (
    <div className="lp">
      <header className="lp-nav">
        <div className="lp-wrap row between">
          <div className="row" style={{ gap: '.7rem' }}><Logo size={34} /><div style={{ lineHeight: 1.2 }}><b style={{ fontSize: '.92rem' }}>{t.brand}</b><div className="xs muted">{t.sub}</div></div></div>
          <nav className="lp-links" aria-label="Page sections">
            <a href="#about" onClick={e => { e.preventDefault(); scrollTo('about'); }}>{t.nAbout}</a><a href="#mission" onClick={e => { e.preventDefault(); scrollTo('mission'); }}>{t.nMission}</a>
            <a href="#how" onClick={e => { e.preventDefault(); scrollTo('how'); }}>{t.nHow}</a><a href="#impact" onClick={e => { e.preventDefault(); scrollTo('impact'); }}>{t.nImpact}</a><a href="#who" onClick={e => { e.preventDefault(); scrollTo('who'); }}>{t.nWho}</a>
          </nav>
          <div className="row" style={{ gap: '.5rem' }}>
            <label className="lp-lang"><Languages size={16} aria-hidden="true" /><span className="sr">{t.lang}</span>
              <select value={lang} onChange={e => setPrefs({ lang: e.target.value as L })} aria-label={t.lang}><option value="en">English</option><option value="or">ଓଡ଼ିଆ</option><option value="hi">हिन्दी</option></select></label>
            <button className="lp-theme" aria-label={(ui.prefs.theme === 'dark' || (ui.prefs.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? 'Switch to light mode' : 'Switch to dark mode'} title={(ui.prefs.theme === 'dark' || (ui.prefs.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? 'Light mode' : 'Dark mode'} onClick={() => setPrefs({ theme: (ui.prefs.theme === 'dark' || (ui.prefs.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? 'light' : 'dark' })}>{(ui.prefs.theme === 'dark' || (ui.prefs.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}</button>
            <button className="btn primary" onClick={() => setOpen(true)}><Lock size={15} />{t.login}</button>
          </div>
        </div>
      </header>

      <Carousel t={t} />
      <div className="lp-hero-cta lp-wrap">
        <button className="btn primary lg" onClick={() => setOpen(true)}>{t.cta1}<ArrowRight size={18} /></button>
        <button className="btn lg" onClick={() => scrollTo('about')}>{t.cta2}</button>
      </div>

      <section id="about" className="lp-sec"><div className="lp-wrap lp-two">
        <Reveal><span className="lp-eyebrow">{t.nAbout}</span><h2>{t.aboutH}</h2><p>{t.aboutP1}</p><p>{t.aboutP2}</p></Reveal>
        <Reveal className="lp-tile"><div className="lp-art"><Pic n={0} /></div></Reveal>
      </div></section>

      <section id="mission" className="lp-sec alt"><div className="lp-wrap">
        <Reveal><span className="lp-eyebrow">{t.nMission}</span><h2>{t.missionH}</h2><p className="lp-lead">{t.missionP}</p></Reveal>
        <div className="lp-grid3">{[[Eye, 'm1'], [Users, 'm2'], [BadgeCheck, 'm3']].map(([I, k], n) => { const Ico = I as typeof Eye; return <Reveal key={n}><div className="lp-card"><span className="lp-ico"><Ico size={20} /></span><h3>{t[`${k}t`]}</h3><p>{t[`${k}d`]}</p></div></Reveal>; })}</div>
      </div></section>

      <section id="how" className="lp-sec"><div className="lp-wrap">
        <Reveal><span className="lp-eyebrow">{t.nHow}</span><h2>{t.howH}</h2><p className="lp-lead">{t.howP}</p></Reveal>
        <ol className="lp-steps">{steps.map(n => <Reveal key={n}><li><span className="lp-n">{n}</span><div><b>{t[`h${n}`]}</b><p>{t[`h${n}d`]}</p></div></li></Reveal>)}</ol>
      </div></section>

      <section id="impact" className="lp-sec dark"><div className="lp-wrap">
        <Reveal><span className="lp-eyebrow">{t.nImpact}</span><h2>{t.impactH}</h2><p className="lp-lead">{t.impactP}</p></Reveal>
        <div className="lp-stats">{[['10', 'i1'], ['6', 'i2'], ['13', 'i3'], ['0', 'i4']].map(([n, k]) => <Reveal key={k}><div className="lp-stat"><b>{n}</b><span>{t[k]}</span></div></Reveal>)}</div>
      </div></section>

      <section id="who" className="lp-sec"><div className="lp-wrap">
        <Reveal><span className="lp-eyebrow">{t.nWho}</span><h2>{t.whoH}</h2><p className="lp-lead">{t.whoP}</p></Reveal>
        <div className="lp-grid4">{[1, 2, 3, 4].map(n => <Reveal key={n}><div className="lp-card"><h3>{t[`w${n}t`]}</h3><p>{t[`w${n}d`]}</p></div></Reveal>)}</div>
      </div></section>

      <section className="lp-sec alt"><div className="lp-wrap">
        <Reveal><h2>{t.galH}</h2></Reveal>
        <div className="lp-gallery">{['g1', 'g2', 'g3', 'g4'].map((k, n) => { return <Reveal key={n}><figure><div className="lp-art"><Pic n={n} /></div><figcaption>{t[k]}</figcaption></figure></Reveal>; })}</div>
      </div></section>

      <section className="lp-sec"><div className="lp-wrap">
        <Reveal><h2>{t.prH}</h2></Reveal>
        <div className="lp-grid4">{[[Lock, 1], [ShieldCheck, 2], [BarChart3, 3], [Globe, 4]].map(([I, n]) => { const Ico = I as typeof Lock; return <Reveal key={n as number}><div className="lp-card"><span className="lp-ico"><Ico size={20} /></span><h3>{t[`p${n}t`]}</h3><p>{t[`p${n}d`]}</p></div></Reveal>; })}</div>
      </div></section>

      <section className="lp-cta"><div className="lp-wrap"><h2>{t.ctaH}</h2><p>{t.ctaP}</p><button className="btn lg lp-white" onClick={() => setOpen(true)}><Lock size={16} />{t.login}<ArrowRight size={18} /></button></div></section>
      <footer className="lp-foot"><div className="lp-wrap"><div className="row" style={{ gap: '.6rem' }}><Logo size={28} light /><b>{t.brand}</b></div><p className="xs">{t.foot}</p></div></footer>

      {open && <Modal title={t.modalT} onClose={close}><LoginPanel /></Modal>}
    </div>
  );
}
