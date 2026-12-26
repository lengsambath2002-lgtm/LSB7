// Edit this file to make the blog yours.
export const site = {
  name: { en: 'LENG SAMBATH', ko: '렝 썸빳' },
  intro: {
    en: 'I’m a full-stack software engineer from Cambodia. I build websites and web applications, and write about code and everyday life.',
    ko: '캄보디아 출신 풀스택 소프트웨어 엔지니어입니다. 웹사이트와 웹 애플리케이션을 만들고, 코드와 일상을 기록합니다.',
  },
  // Add your own, for example { label: 'GitHub', url: 'https://github.com/you' }
  links: [{ label: 'GitHub', url: 'https://github.com/lengsambath2002-lgtm' }] as { label: string; url: string }[],
  // What Google and link previews show.
  seo: {
    siteName: 'LSB7',
    person: 'Leng Sambath',
    otherNames: ['Sambath Leng', 'Sambath', '렝 썸빳', 'LSB7'],
    title: {
      en: 'Leng Sambath (LSB7) – Full-Stack Software Engineer',
      ko: '렝 썸빳 (Leng Sambath, LSB7) – 풀스택 소프트웨어 엔지니어',
    },
    description: {
      en: 'Leng Sambath (LSB7) is a full-stack software engineer from Cambodia. Projects, and posts about code and everyday life.',
      ko: '캄보디아 출신 풀스택 소프트웨어 엔지니어 렝 썸빳(Leng Sambath, LSB7)의 웹사이트입니다. 프로젝트와 코드, 일상 이야기를 기록합니다.',
    },
    about: {
      en: 'About Leng Sambath, a full-stack software engineer from Takeo, Cambodia: work, skills and background.',
      ko: '캄보디아 타케오 출신 풀스택 소프트웨어 엔지니어 렝 썸빳(Leng Sambath)의 일, 기술, 자라온 이야기입니다.',
    },
    jobTitle: { en: 'Full-stack software engineer', ko: '풀스택 소프트웨어 엔지니어' },
    // These three repeat what the About page says. Change them together.
    worksFor: 'Kosign',
    alumniOf: 'Royal University of Phnom Penh',
    knowsAbout: ['Next.js', 'JavaScript', 'Java', 'Spring Boot', 'REST APIs', 'PostgreSQL', 'Supabase', 'Firebase'],
    image: '/share.png',
    // The code from Google Search Console ("HTML tag" method), only the part inside content="...".
    googleVerification: '',
  },
};

export const langs = ['en', 'ko'] as const;
export type Lang = (typeof langs)[number];

export const categories = ['life', 'tech', 'photo'] as const;
export type Category = (typeof categories)[number];

export const ui = {
  en: {
    posts: 'Posts', projects: 'Projects', photos: 'Photos', about: 'About',
    recent: 'Recent posts', allPosts: 'All posts', allPhotos: 'All photos', all: 'All',
    life: 'Life', tech: 'Tech', photo: 'Photo',
    empty: 'No posts here yet.', skip: 'Skip to content', switchTo: '한국어', place: 'Takeo, Cambodia',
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
    empty: '아직 글이 없습니다.', skip: '본문으로 건너뛰기', switchTo: 'English', place: '캄보디아 타케오',
    menu: '주 메뉴', filter: '분류', date: '날짜', category: '분류',
    allProjects: '프로젝트 전체 보기', noProjects: '프로젝트를 준비하고 있습니다.', visit: '웹사이트 방문',
    client: '고객', year: '연도', problem: '해결할 문제', work: '진행한 작업', result: '결과', builtWith: '사용 기술',
    contact: '비슷한 프로젝트를 생각하고 계신가요?', projectsDown: '지금은 프로젝트를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.',
    setup: 'Supabase를 연결하면 글이 여기에 나타납니다. .env 파일에 프로젝트 URL과 publishable 키를 넣어 주세요.',
    down: '지금은 글을 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.',
  },
};
