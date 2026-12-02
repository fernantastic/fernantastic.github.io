+++
draft = false
title = "Open-Source Learning Platform for Shader Art"
home_img = "projects/shaderclass/shadereditor.png"
home_title = "10-week Shaders Course and Open-Source Learning Platform"
home_subtitle = "Teaching, Creative Software, Three/WebGL"
side = """
Roles:
Teaching
Creative Tool Development
Graphics Programming

Tools:
GLSL / WebGL2
TypeScript / Vite
Monaco Editor
Yjs / WebSockets
Cloudflare Pages
D1 / Durable Objects / R2
Codex
"""
description = """
I created a live visual coding sketchbook where students can **edit GLSL code and collaborate on visual sketches in the browser.**

Built for my 10-week shader class **Shaders Demystified: Graphics code as material for visual artists** at the [School for Poetic Computation](https://sfpc.study), Fall 2026.

It started as a tool for my experiments and grew into a classroom app with student galleries, collaborative editing and creative coding tools.

## Live Demo
### See an online demo here:
  - [https://shaderclass-demo.pages.dev](https://shaderclass-demo.pages.dev/browse?list=professor)

### Open Source repository at:
  - [https://github.com/fernantastic/shadertown](https://github.com/fernantastic/shadertown)

### Features

* Live GLSL editing with instant preview
* Control panel for tweaking values
* Collaborative editing
* Accounts and class material administration
* Categorized teaching examples and student galleries
* And more...

"""
+++

<!--{{< img "projects/shaderclass/shader-gallery.jpg" "" >}}-->

<!--I enjoy making creative tools where you can quickly try an idea and see what happens. For this class I wanted students to open a shader they liked, change a few things, and start finding their own images in it.-->

<!--I built the editor, rendering tools and example library, then added the online features for saving work and using it together in class.-->

## Live shader editing

Students can edit GLSL code on a browser editor on one side and see the immediate resulting image on the other, with live parameters generated automatically.

{{< loopvideo "rings" "" >}}

The editor uses Monaco and a custom WebGL2 renderer, resolving GLSL via an automatic compiler with errors shown clearly on top of the image and highlighted on the code.

## Sketch library 

The teacher can categorize examples for students to learn from and students can choose to highlight their own work onto a shared class library.

{{< img "projects/shaderclass/shader-library.jpg" "" >}}


## Collaborative shader editing

Special collaborative rooms let students edit a shader together and see everyone's changes in real time. They can pair with another student to learn together, specially when working online.

{{< loopvideo "sphere" "" >}}


## A learning platform 

The platform also includes tools for visualizing code visually and classroom material, articles and additional resources.

{{< img "projects/shaderclass/debugging.jpg" "" >}}
{{< img "projects/shaderclass/help-panel.jpg" "" >}}


## Timeline animation

A tool for editing into a video lets students create audiovisual projects with their shaders.

{{< img "projects/shaderclass/demo-editor.jpg" "" >}}

## AI Use

Using LLMs in creating the tool allowed for creating the scaffolding and adding features students requested live, with targeted prompts based on my experience building tools and creative software. 

{{< loopvideo "palette" "" >}}

## Find out more

 - **Try a preview version of the platform:**
   - [https://shaderclass-demo.pages.dev](https://shaderclass-demo.pages.dev/browse?list=professor)
 - [Syllabus for **Shaders Demystified: Graphics code as material for visual artists** ](https://docs.google.com/document/d/16ke5wh2Y4fNhdk2Cvqo_5nPw9pt13BHWr1lsWbldQPo/edit?usp=sharing)
