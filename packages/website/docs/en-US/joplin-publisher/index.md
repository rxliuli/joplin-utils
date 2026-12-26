# Joplin Publisher

## Introduction

Publish Joplin notes to GitHub, and automate the build and deployment process using GitHub Actions.

## Usage

### GitHub

1. If you haven't already, [sign up](https://github.com/signup) for a GitHub account.
2. Use the template project [joplin-blog-template](https://github.com/joplin-utils/joplin-blog-template) to create a new repository named `<github username>.github.io`
   ![create 1](/images/joplin-publisher-github-create-1.png)
   ![create 2](/images/joplin-publisher-github-create-2.png)
   ![create 3](/images/joplin-publisher-github-create-3.png)
3. Navigate to Settings > Pages > Build and deployment, and select GitHub Actions
   ![setting 1](/images/joplin-publisher-github-setting-1.png)
4. [Create](https://github.com/settings/personal-access-tokens/new) a GitHub token, selecting at least the content and `<github username>.github.io` repository permissions. Copy the token after creation.
   ![setting 2](/images/joplin-publisher-github-setting-2.png)

### Joplin

1. Install the plugin, <https://joplinapp.org/plugins/plugin/rxliuli.joplin-publisher/>
2. Open Joplin > Settings > Plugins > Publisher, and set GitHub token/username/repo
   ![setting 1](/images/joplin-publisher-joplin-setting-1.png)
3. Choose a note and add the tag **blog**
   ![setting 2](/images/joplin-publisher-joplin-setting-2.png)
4. Click Tools > Publish to GitHub to publish
   ![publish 1](/images/joplin-publisher-joplin-publish-1.png)

Wait for a couple of minutes, then you can visit `<github username>.github.io` to see your published notes.

![blog](/images/joplin-publisher-joplin-blog-1.png)

You can continue to add the blog tag to notes you wish to publish, then run **Publish to GitHub** again, which will update the notes on the website.

## Customizing Title, Tags, and Categories

By default, published metadata comes directly from Joplin:

| Field      | Source                                                           |
| ---------- | ---------------------------------------------------------------- |
| Title      | Note title (leading `# ` is stripped)                            |
| Tags       | All note tags excluding the publish trigger tag (default `blog`) |
| Categories | Notebook hierarchy path containing the note                      |
| Dates      | Note creation and last update timestamps                         |

If you want a note to use a different title, tags, or categories on your blog, add a directive block in the **note body**:

```markdown
<!-- publish
title: OpenGL Basics: Coordinate Systems and Transforms
tags: [OpenGL, Graphics]
categories:
  - Tech
  - Graphics
-->
```

Because the directive uses an HTML comment, it stays hidden in Joplin's preview and is automatically removed before publishing.

### Fields

| Field        | Required | Description                                                                  |
| ------------ | -------- | ---------------------------------------------------------------------------- |
| `title`      | No       | Published post title; falls back to the Joplin note title when omitted       |
| `tags`       | No       | Published post tags; falls back to the Joplin note tags when omitted         |
| `categories` | No       | Published post categories; falls back to the notebook hierarchy when omitted |

- All three fields are optional—include only what you want to override.
- `tags` and `categories` support inline lists (`[a, b]` or `a, b`) as well as multi-line YAML lists (`- a`). Use `tags: []` or `categories: []` to explicitly clear them.
- `title` may contain colons (for example, `title: Design Patterns: Creational`).
- Matching surrounding quotes are stripped automatically; unknown fields are ignored and logged as warnings.
- Directive examples inside fenced code blocks (` ``` ` / `~~~`) are ignored, and only the first directive block in a note takes effect.

### Notes

- Hexo interprets `categories` as a hierarchy (each item is a child of the previous one), matching the default notebook hierarchy behavior. Provide a single item for a top-level category.
- `categories` does not apply when using Hugo, as the Hugo output metadata does not include a `categories` field.
- File names and permalinks are based on the note ID, so changing `title` does not break existing links.
- Avoid putting `-->` inside a directive block, as it terminates the HTML comment early.

## Configuration

Since Hexo is used for rendering, you can configure it in the created GitHub repository. The theme currently used is Fluid, and you can modify the corresponding theme settings.

For example, if you want to change the site's title, you can modify `title` in `_config.yml`

![hexo-setting-1](/images/joplin-publisher-hexo-setting-1.png)

To update the background image of the homepage, you can modify `index.banner_img` in `_config.fluid.yml`

![hexo-setting-2](/images/joplin-publisher-hexo-setting-2.png)

References

- Hexo documentation: <https://hexo.io/>
- Fluid theme documentation: <https://hexo.fluid-dev.com/docs/en/guide/>
