# Underpaint 2
A small texture painting tool: `/paint/`. Open a GLB, FBX or OBJ, load the front / left / right / back pictures it was made from, paint them through onto the texture, save.
- `paint.js`: everything on screen. Brush dabs are drawn into a mask the size of the screen, and the mask is thrown onto the texture through the camera (no subdividing, no unwrapping). The camera has no perspective.
- A picture hangs in front of its own side of the model and stays there: you can turn the model and keep painting from it.
- `glb.js`: saves a GLB by exchanging only the picture inside the file. FBX and OBJ go through `lib/GLTFExporter.js`.
- `lib/`: three.js r180 add-ons (MIT, `../vendor/three-LICENSE`), import paths shortened. Files never leave the device.

Selection: the Select tool (A) marks polygons with a brush, Alt or "Take away" removes them. With "Only paint selection" every brush, "Project it all" included, stays inside; nothing selected = no limit. Meshes are opened out into single polygons for this in memory only (`polygons()`), the saved file keeps its own mesh.
