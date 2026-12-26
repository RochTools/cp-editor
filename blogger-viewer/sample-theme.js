// نمونہ ٹیمپلیٹ
const SAMPLE_THEME = `<html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title><data:blog.title /></title>
        
      <b:skin><![CDATA[
/* CSS Reset & Variables */
:root {
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  --bg-main: #f8fafc;
  --bg-card: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --border-color: #e2e8f0;
  --radius-sm: 6px;
  --radius-md: 12px;
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.05);
  --shadow-md: 0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -2px rgba(0,0,0,0.05);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-sans);
  background-color: var(--bg-main);
  color: var(--text-primary);
  line-height: 1.6;
  padding-bottom: 4rem;
}

/* Header & Navigation */
.site-header {
  background: var(--bg-card);
  border-bottom: 1px solid var(--border-color);
  padding: 1.5rem 2rem;
  margin-bottom: 2.5rem;
  position: sticky;
  top: 0;
  z-index: 10;
  backdrop-filter: blur(8px);
}

.header-container {
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.site-title {
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  text-decoration: none;
}

.site-tagline {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* Layout Grid */
.main-layout {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.feed-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 2rem;
}

/* Article Cards */
.post-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.post-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.post-media {
  width: 100%;
  height: 200px;
  object-fit: cover;
  background-color: #f1f5f9;
}

.post-content {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}

.post-title {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.35;
  margin-bottom: 0.75rem;
  color: var(--text-primary);
}

.post-excerpt {
  font-size: 0.9375rem;
  color: var(--text-secondary);
  margin-bottom: 1.25rem;
  flex-grow: 1;
}

.post-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color);
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.read-more-btn {
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--accent);
  text-decoration: none;
  transition: color 0.15s ease;
}

.read-more-btn:hover {
  color: var(--accent-hover);
}

/* Navigation Links */
.nav-links a {
  color: var(--text-secondary);
  text-decoration: none;
  font-weight: 500;
  margin-left: 1.5rem;
}
.nav-links a:hover {
  color: var(--accent);
}

/* Tag Badges */
.labels-list {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.label-badge {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--accent);
  background: #eff6ff;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  text-decoration: none;
}

/* Title Links */
.title-link {
  text-decoration: none;
  color: inherit;
}
.title-link:hover .post-title {
  color: var(--accent);
}

/* Single Post Page */
.single-post, .single-page {
  background: var(--bg-card);
  padding: 2.5rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  max-width: 780px;
  margin: 0 auto;
}

.single-title {
  font-size: 2.25rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
  margin-bottom: 0.75rem;
}

.post-byline {
  color: var(--text-muted);
  font-size: 0.875rem;
  margin-bottom: 1.5rem;
}

.hero-image {
  width: 100%;
  max-height: 400px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  margin-bottom: 2rem;
}

.article-body {
  font-size: 1.125rem;
  line-height: 1.75;
  color: #334155;
}

.article-body p {
  margin-bottom: 1.5rem;
}

.article-body h3 {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 2rem 0 1rem 0;
  color: var(--text-primary);
}

.article-body pre {
  background: #0f172a;
  color: #f8fafc;
  padding: 1.25rem;
  border-radius: var(--radius-sm);
  overflow-x: auto;
  margin-bottom: 1.5rem;
}

/* Comments Section */
.comments-section {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--border-color);
}

.comment-card {
  background: var(--bg-main);
  padding: 1.25rem;
  border-radius: var(--radius-sm);
  margin-top: 1rem;
}

.comment-author {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
}

.comment-time {
  color: var(--text-muted);
}
]]></b:skin>
</head>
      <body>
        <header class="site-header">
          <div class="header-container">
            <div>
              <a href="/" class="site-title">
                <data:blog.title />
              </a>
              <p class="site-tagline"><data:blog.description /></p>
            </div>
            <nav class="nav-links">
              <a href="/">Home</a>
              <a href="/p/about">About</a>
            </nav>
          </div>
        </header>

        <main class="main-layout">
          <b:section id="main-content" class="main-container">
            <b:widget id="Blog1" type="Blog" title="Blog Posts"><b:includable id="main">

              
              <b:if cond="data:view.isMultipleItems">
                <div class="feed-container">
                  <b:loop values="data:posts" var="post"><article class="post-card">
                        <b:if cond="data:post.featuredImage">
                          <a expr:href="data:post.url">
                            <img class="post-media" expr:src="data:post.featuredImage" alt="Post graphic" />
                          </a>
                        </b:if>

                        <div class="post-content">
                          <div class="labels-list">
                            <b:loop values="data:post.labels" var="label"><a expr:href="data:label.url" class="label-badge">
                                  <data:label.name />
                                </a></b:loop>
                          </div>

                          <a expr:href="data:post.url" class="title-link">
                            <h2 class="post-title"><data:post.title /></h2>
                          </a>

                          <p class="post-excerpt"><data:post.snippet /></p>

                          <div class="post-meta">
                            <span><data:post.date /></span>
                            <a expr:href="data:post.url" class="read-more-btn">
                              Read Story &rarr;
                            </a>
                          </div>
                        </div>
                      </article></b:loop>
                </div>
              </b:if>

              
              <b:if cond="data:view.isPost">
                <b:loop values="data:posts" var="post"><article class="single-post">
                      <header class="post-header">
                        <h1 class="single-title"><data:post.title /></h1>
                        <div class="post-byline">
                          <span>Published on <data:post.date /></span>
                        </div>
                      </header>

                      <b:if cond="data:post.featuredImage">
                        <img class="hero-image" expr:src="data:post.featuredImage" alt="Article Banner" />
                      </b:if>

                      <div class="article-body">
                        <data:post.body />
                      </div>

                      
                      <b:if cond="data:post.allowComments">
                        <section class="comments-section">
                          <h3>Comments (<data:post.numComments />)</h3>
                          <b:loop values="data:post.comments" var="comment"><div class="comment-card">
                                <div class="comment-author">
                                  <strong><data:comment.author.name /></strong>
                                  <span class="comment-time"><data:comment.timestamp /></span>
                                </div>
                                <p><data:comment.body /></p>
                              </div></b:loop>
                        </section>
                      </b:if>
                    </article></b:loop>
              </b:if>

              
              <b:if cond="data:view.isPage">
                <article class="single-page">
                  <header class="post-header">
                    <h1 class="single-title"><data:page.title /></h1>
                  </header>
                  <div class="article-body">
                    <data:page.body />
                  </div>
                </article>
              </b:if>

            </b:includable></b:widget>
          </b:section>
        </main>
      </body>
    </html>`;
