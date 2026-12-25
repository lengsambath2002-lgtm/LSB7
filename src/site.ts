// Edit this file to make the blog yours.
export const site = {
  name: { en: 'LENG SAMBATH', ko: '렝 썸빳' },
  intro: {
    en: 'I write about everyday life, the code I work on, and the photos I take along the way.',
    ko: '일상과 코드, 그리고 그 사이에 찍은 사진을 기록합니다.',
  },
  // Add your own, for example { label: 'GitHub', url: 'https://github.com/you' }
  links: [] as { label: string; url: string }[],
};

export const langs = ['en', 'ko'] as const;
export type Lang = (typeof langs)[number];

export const categories = ['life', 'tech', 'photo'] as const;
export type Category = (typeof categories)[number];

/** The small picture next to each page name. */
export const icons = { home: '👋', posts: '📝', projects: '💼', photos: '📷', about: '🙂', life: '🌿', tech: '💻', photo: '📷' };

export const ui = {
  en: {
    posts: 'Posts', projects: 'Projects', photos: 'Photos', about: 'About',
    recent: 'Recent posts', allPosts: 'All posts', allPhotos: 'All photos', all: 'All',
    life: 'Life', tech: 'Tech', photo: 'Photo',
    empty: 'No posts here yet.', skip: 'Skip to content', switchTo: '한국어',
    menu: 'Main', filter: 'Categories', date: 'Date', category: 'Category',
    allProjects: 'All projects', noProjects: 'Projects are coming soon.', visit: 'Visit the website',
    client: 'Client', year: 'Year', problem: 'The problem', work: 'What I did', result: 'The result', builtWith: 'Built with',
    contact: 'Have something similar in mind?', projectsDown: 'Projects can’t be loaded right now. Please try again in a moment.',
    setup: 'Posts will appear here once Supabase is connected. Add your project URL and publishable key to the .env file.',
    down: 'Posts can’t be loaded right now. Please try again in a moment.',
  },
  ko: {
    posts: '글', projects: '프로젝트', photos: '사진', about: '소개',
    recent: '최근 글', allPosts: '글 전체 보기', allPhotos: '사진 전체 보기', all: '전체',
    life: '일상', tech: '기술', photo: '사진',
    empty: '아직 글이 없습니다.', skip: '본문으로 건너뛰기', switchTo: 'English',
    menu: '주 메뉴', filter: '분류', date: '날짜', category: '분류',
    allProjects: '프로젝트 전체 보기', noProjects: '프로젝트를 준비하고 있습니다.', visit: '웹사이트 방문',
    client: '고객', year: '연도', problem: '해결할 문제', work: '진행한 작업', result: '결과', builtWith: '사용 기술',
    contact: '비슷한 프로젝트를 생각하고 계신가요?', projectsDown: '지금은 프로젝트를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.',
    setup: 'Supabase를 연결하면 글이 여기에 나타납니다. .env 파일에 프로젝트 URL과 publishable 키를 넣어 주세요.',
    down: '지금은 글을 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.',
  },
};
