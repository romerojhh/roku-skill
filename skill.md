---
name: roku-dev
description: Use when the user asks to build a Roku channel, write BrightScript, implement SceneGraph components, or work with any Roku SDK API. Triggers on: "build a Roku", "write BrightScript", "SceneGraph", "Roku channel", roUrlTransfer, ContentNode, Task node, or any mention of Roku development.
---

# Roku Development

## Workflow

Before writing any Roku code:

1. Call `search_roku_docs` with the topic (e.g. "video playback", "keyboard input", "http request")
2. Call `fetch_roku_doc` on the 2-3 most relevant slugs from the results
3. Write code using the fetched API reference as ground truth — do not guess field names or method signatures

## Roku Architecture: What Claude Must Know

### Threading
- **UI/render thread**: runs the SceneGraph scene and component `init()` functions. Never do network or blocking I/O here.
- **Task thread**: created via `<Task>` node. The only place to do network requests (`roUrlTransfer`), file I/O, or long computation. Communicate back to UI via node fields with observers.

### SceneGraph XML structure
Every component is an XML file in `components/`:
```xml
<?xml version="1.0" encoding="utf-8" ?>
<component name="MyComponent" extends="Group">
  <interface>
    <field id="myField" type="string" onChange="onMyFieldChange" />
  </interface>
  <script type="text/brightscript" uri="pkg:/components/MyComponent.brs" />
  <children>
    <!-- child nodes here -->
  </children>
</component>
```

### BrightScript gotchas
- Variables are case-insensitive: `myVar`, `MYVAR`, and `MyVar` are the same
- Arrays are 0-indexed. Use `roArray` methods: `Push()`, `Pop()`, `Count()`
- No null — use `Invalid` to represent absence
- String concatenation: `"hello " + name` (not template literals)
- Function return: `return value` — functions without return return `Invalid`
- `m` is the component's self-reference (like `this`)

### Manifest file (required at `pkg:/manifest`)
```
title=My Channel
major_version=1
minor_version=0
build_version=0
mm_icon_focus_hd=pkg:/images/channel-poster_hd.png
splash_screen_hd=pkg:/images/splash_hd.jpg
```

### HTTP requests (Task thread only)
```brightscript
url = CreateObject("roUrlTransfer")
url.SetUrl("https://api.example.com/data")
url.SetCertificatesFile("common:/certs/ca-bundle.crt")
url.AddHeader("Content-Type", "application/json")
response = url.GetToString()
```

### Typical app structure
```
pkg:/
  manifest
  source/
    main.brs          ' app entry point, launches Scene
  components/
    MainScene.xml     ' root Scene component
    MainScene.brs
    HomeScreen.xml    ' child components
    HomeScreen.brs
  images/
```
