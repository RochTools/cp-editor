// نمونے کا بلاگ ڈیٹا (NeoSpot سے)
const MOCK = {
  blog: {
    title: 'Aura — Modern Design & Tech',
    description: 'Exploring software architecture, modern compilers, and frontend systems.',
    canonicalUrl: 'http://localhost:3000',
    homepageUrl: 'http://localhost:3000',
    url: 'http://localhost:3000',
    locale: 'en',
    encoding: 'UTF-8',
    languageDirection: 'ltr',
    blogId: '9876543210',
    isMobile: false,
    isMobileRequest: false,
    faviconUrl: 'https://www.google.com/favicon.ico',
  },

  view: {
    isHomepage: true,
    isPost: false,
    isPage: false,
    isMultipleItems: true,
    isSearch: false,
    isArchive: false,
    isError: false,
    pageType: 'index',
  },

  posts: [
    {
      id: 'post-101',
      title: 'Building a Compiler for Legacy XML Templating Engines',
      body: `
        <p class="lead">Legacy templating engines often restrict developer experience by forcing proprietary XML markup or synchronous server renders.</p>
        <p>By parsing custom JSX primitives into standard AST nodes, we can transpile modern component trees directly into legacy targets like Blogger XML.</p>
        <h3>The AST Transformation Strategy</h3>
        <p>Instead of relying on fragile string concatenation, operating on an Abstract Syntax Tree guarantees structural validity across complex nested conditionals and loops.</p>
        <pre><code>const compiler = new BloggerCompiler({ target: 'theme.xml' });</code></pre>
        <p>This enables full TypeScript autocompletion, CSS bundling via ESBuild, and instant browser preview capabilities during theme development.</p>
      `,
      snippet: 'Learn how to construct a custom Babel AST transformer that converts React/JSX primitives directly into legacy XML markup structures.',
      url: '/post/building-a-compiler',
      link: '/post/building-a-compiler',
      date: 'September 28, 2026',
      timestamp: '2026-09-28T08:30:00Z',
      author: {
        name: 'Alex Vance',
        profileUrl: '#',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        authorId: 'user-01',
      },
      labels: [
        { name: 'TypeScript', url: '/search/label/TypeScript' },
        { name: 'Compilers', url: '/search/label/Compilers' },
      ],
      featuredImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
      numComments: 2,
      allowComments: true,
      comments: [
        {
          id: 'comment-1',
          body: 'This AST compiler strategy makes Blogger theme development enjoyable again!',
          timestamp: '2 hours ago',
          author: {
            name: 'Sarah Connor',
            profileUrl: '#',
            avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
            authorId: 'user-02',
          },
          isDeleted: false,
        },
        {
          id: 'comment-2',
          body: 'How are you handling nested loop scope bindings during evaluation?',
          timestamp: '1 hour ago',
          author: {
            name: 'Marcus Wright',
            profileUrl: '#',
            avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
            authorId: 'user-03',
          },
          isDeleted: false,
        },
      ],
    },
    {
      id: 'post-102',
      title: 'Minimalist Typography Rules for Technical Blogs',
      body: `
        <p>Good typography is silent. When text hierarchy is designed intentionally, reader comprehension increases dramatically without needing excessive visual decorations.</p>
        <p>Key guidelines include locking font sizes to a modular ratio, maintaining an optimal line length between 45 and 75 characters, and establishing generous vertical rhythm.</p>
      `,
      snippet: 'An exploration of baseline grids, fluid type scales, and line-height ratios that make technical documentation effortless to digest.',
      url: '/post/minimalist-typography',
      link: '/post/minimalist-typography',
      date: 'September 24, 2026',
      timestamp: '2026-09-24T14:15:00Z',
      author: {
        name: 'Elena Rostova',
        profileUrl: '#',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
        authorId: 'user-02',
      },
      labels: [
        { name: 'Design', url: '/search/label/Design' },
        { name: 'CSS', url: '/search/label/CSS' },
      ],
      featuredImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80',
      numComments: 0,
      allowComments: true,
      comments: [],
    },
    {
      id: 'post-103',
      title: 'Designing Ultra-Fast Frontend State Engines',
      body: `
        <p>Modern frontend applications often over-complicate reactive state propagation by placing heavy abstractions on top of standard DOM mutations.</p>
        <p>By keeping state structures immutable and decoupling render evaluation from DOM painting, we achieve near-zero layout thrashing even during continuous stream updates.</p>
      `,
      snippet: 'How fine-grained reactivity and minimal render loops keep web interfaces responsive under high frequency updates.',
      url: '/post/ultra-fast-frontend-state',
      link: '/post/ultra-fast-frontend-state',
      date: 'September 20, 2026',
      timestamp: '2026-09-20T10:00:00Z',
      author: {
        name: 'Alex Vance',
        profileUrl: '#',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        authorId: 'user-01',
      },
      labels: [
        { name: 'Architecture', url: '/search/label/Architecture' },
        { name: 'JavaScript', url: '/search/label/JavaScript' },
      ],
      featuredImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
      numComments: 1,
      allowComments: true,
      comments: [
        {
          id: 'comment-3',
          body: 'Subscribed! Looking forward to seeing the performance benchmarks on this state architecture.',
          timestamp: '3 days ago',
          author: {
            name: 'David Chen',
            profileUrl: '#',
            avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
            authorId: 'user-04',
          },
          isDeleted: false,
        },
      ],
    },
  ],

  pages: [
    {
      id: 'page-about',
      title: 'About Aura Engine',
      body: `
        <p>Aura is an experimental framework created to bridge modern frontend tools (React, Babel, TypeScript, ESBuild) with Google Blogger's XML architecture.</p>
        <p>Developed to empower developers to build beautiful, fast, component-driven themes without sacrificing Blogger hosting infrastructure.</p>
      `,
      url: '/p/about',
    },
  ],
};
