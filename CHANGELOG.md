# Changelog

All notable changes to this package are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

**While the version is below `1.0.0`, the minor slot carries breaking changes** —
`0.1.x` → `0.2.0` may break the API. Pin an exact version if that matters to you.

Two things count as breaking here that are easy to overlook:

- **A change in rendered SVG output.** The golden suite (`test/__golden__/`) exists
  precisely to make those visible; regenerating a golden is never a silent act.
- **A bump of `DOM_CONTRACT_VERSION`.** Renderer and viewer negotiate on it, so a
  mismatch makes `createViewer()` refuse to mount.

## [Unreleased]

## [0.28.5] - 2026-12-13

### Added

- `directCamera` in the options of `createViewer`: the wheel zooms without Ctrl, by how far it turned, and a drag with the middle button moves the drawing. Both hold for a Scene as well. `true` is for a drawing that fills its page. `'pressed'` is for a drawing within a page that scrolls: the camera is direct from a press on the drawing until the pointer leaves it. Off by default.
- `viewer.moves()` tells whether a drawing changes with time on its own, by a shader that runs, also on a Canvas of a Scene. A page can show a pause button only where there is something to hold.

### Fixed

- `viewer.setPaused()` also holds the shaders on a Canvas of a Scene. Before, they ran on.

## [0.28.4] - 2026-12-12

### Fixed

- `applyPropertyChange` writes a property in `style` or `layout` when the owner has no such block yet, such as `style.fill` on a shape whose look comes only from a `Style` class. The block is written with the property in it; before, the change was lost without notice. Blocks with an id, such as `Series[x]`, are still not created.

## [0.28.3] - 2026-12-11

### Added

- `depthGlow` lies over a figure on a plain ground and turns it into a soft body of light: it swells from its outline like a cushion and is coloured from `far` over `mid` to `near`, lit along its slope with `relief` and `lightAngle`, warmed in its core with `core`, `coreSize` and `coreColor`, and blurred at its edge with `edge`. `ground` is the colour of the ground the figure stands on, `tolerance` how far a colour may differ from it and still count as ground, and `reach` how far the swelling looks.
- `prismSmear` turns its band of spectrum about its middle with `spectrumAngle`, in degrees; 0 keeps it upright. `spectrumY` sets the height of that middle, which moves the colours along the band and the point it turns about.
- A shader that reads what lies under it now also sees the pictures there.

## [0.28.2] - 2026-12-11

### Added

- `viewer.setSnapTargets()` gives Smart Snap areas beside the drawing to line up with, as the other files that lie next to it on a larger stage.

## [0.28.1] - 2026-12-11

### Fixed

- A block drawn into an empty Model is indented by two spaces, as SFL is written, and no longer by four.

## [0.28.0] - 2026-12-10

### Added

- `signalSmear` tears the top and the bottom into fine dark spikes with `tears`, `tearDepth` and `tearDetail`, which
  flicker with `glitch`. New settings for the jumping bands (`bands`, `shift`), the colour split (`split`), the raster
  of dots (`dotSize`, `dotSpacing`, `dotsSpread`, `dotsX`, `dotsY`), the scan lines (`scan`, `lineWidth`) and the dark
  edge (`edgeWidth`, `jagged`). The defaults keep the picture it drew before.

## [0.27.0] - 2026-12-10

### Added

- `typewriterLayers`, a program for `Shader` that types faded sheets of made-up letters over each other, with smeared
  rows, ribbon colours, ruled lines, bands slipped sideways and ink that skips. Words drawn under it are typed into the
  paper with a ghost beside them. `seed` gives another page, `rows`, `density`, `layers` and `fade` set how much is
  typed, and `paper`, `ink` and three ribbon colours its look.

## [0.26.0] - 2026-12-10

### Added

- Five programs for `Shader`. `heatGlow` is a glowing body that grows and warms from a small cold blue to a large hot
  orange with `heat`. `focusGrid` is a grid of circles, sharp in the middle and blurred into grain toward the edge, with
  `progress` for how far the focus reaches and `unrest` for how much the blurred circles drift. `spectrumBands` is an
  audio spectrum that moves like music, with kick, snare and hats, set by `level`, `beat`, `bass` and `treble`.
  `signalSmear` is a glitching streak field with a split of colour, a dot raster and a torn edge. `prismSmear` streaks
  what lies beneath it sideways into fringes of colour and a band of spectrum, so a text under it becomes a poster.

## [0.25.0] - 2026-12-10

### Added

- Three weather programs for `Shader`, each on its own: `rain` draws slanted streaks in three depths, `snow` drifting
  flakes and `wind` long streaks that bend with gusts. They lay over what is beneath and follow any shape, so a circle
  with `fill: none` puts weather on a round face.

## [0.24.0] - 2026-12-10

### Changed

- A line chart with `categories` names them under its x axis, as a bar chart does, where it used to number the
  steps 0, 1, 2. A line chart without categories keeps its numbers.

### Fixed

- A stack of bars is rounded only at its ends. With `barRoundedBottom` the top segment was rounded below as well, so a stack
  looked cut in the middle; lying down, every segment was rounded at both ends.

## [0.23.3] - 2026-12-08

### Fixed

- `series-without-values` is no longer said for a Series whose values are bound to a data source, as `values: <- sales.amount`.
  The values come with the data, and the chart was drawn right all along.
- `repeat-y-in-scene` is no longer said for a Repeat on a Canvas in a Scene. A Canvas is flat, and y is down on it as on any
  page.

## [0.23.2] - 2026-11-27

### Added

- `runtime.sourceOf(name)` gives the source a name reads now: one the host registered, or the record the runtime made for a
  Parameters block. A host that shows the controls of a figure in a runtime of their own carries the values of that record into the
  runtime of the figure; since 0.23 a source the host registers for a Parameters block is not taken in its place.

## [0.23.1] - 2026-11-24

### Fixed

- `placement-outside-layout` is said only for a block that is placed on a page or in a Scene. A `Shader` turns its pattern by
  `rotation`, which is no place, and is no longer warned about.

## [0.23.0] - 2026-11-24

### Added

- A `Use` in a Scene can carry a `layout` with `position`, `rotation` and one `scale`, and places what its Template makes as a
  whole: moved, turned about x, then y, then z, and made larger evenly. The bodies of a Template stand about its own zero, and a
  chamfer, a cut or a wall of them grows with the scale as it is. A Use inside a Template is placed within the Use of that
  Template, and a Group in a Template carries the placement to what it holds. A Use without a layout stays where its Template
  puts it, so a Template that takes its place as parameters goes on as before. An uneven scale, or anything else in the layout of
  a Use, is an error: a Template takes a parameter for a length.
- A `Group` and a `Repeat` in a Scene place what they hold by the same `layout`, as a whole. Placements nest: a body lies where its
  own layout puts it, within the Group, the Repeat and the Use it is in.
- In a Scene a `Repeat` lays its rows along z and names the place of a cell `x` and `z`, as y is up there. `y` keeps the same value,
  so a Repeat written before goes on as it was.
- A copy of a Template or of a cell of a Repeat takes its references along: `sketch`, `anchor`, `picture` and the ends of a Link that
  name a block of the same copy point at that copy, so a Template can hold a Sketch and the Solid made from it. A name outside the
  copy stays as it is.
- A `sketch`, `symbol`, `loft`, `anchor` or `picture` that names no block of that kind is a warning, `unknown-reference`, instead of a
  cube, a square or a label in the middle without a word.
- A place and a size are written in the layout everywhere: a `Light` reads `layout { position }`, a `Rect` and a `Circle` of a Sketch,
  a `Port` and a `Cut` or `Add` laid into a Symbol read `layout { position, size }`. Their place written on themselves, as `at`,
  `size` or `position`, is still read, with a warning, `placement-outside-layout`, that says how it is written now. A place written on
  any other block itself, where it never did anything, gets the same warning.

### Changed

- A name alone as a value is the value of that name wherever it stands, by one rule for a parameter of a Template, a name of a
  Repeat or of its cell, and a Parameter: `fill: tint` takes the color a Repeat worked out, as it did in a Template. Before, a Repeat
  and a Parameter put in their value only where a number stood. A word that nothing is called stays a word, as `textAlign: left`.
- Every property of a `Repeat` that it does not read itself is a name its cells can use, a number written out as well as one worked
  out: `trunk: 40` is a name now, as `trunk: 20 * 2` was. `where` takes a value written out, as `where: false`. A name that no cell
  uses and that is nearly a word the Repeat reads, as `colums`, is an error that names the word meant.
- A `Solid` made from a Sketch is turned by its own `rotation` on the plane of the Sketch, as its `position` moved it there already;
  before, its rotation did nothing. Its width and depth come from the Sketch and its height from `height`. A `size` in its layout
  is a warning, `sketch-solid-size`; its height is still read from there when no `height` is written.
- `mirror` is the one word for a mirrored twin. The twin no longer carries `flip` as a property; `flip` written by hand still
  mirrors that block alone, with a warning, `flip-written`. `mirror` on a block that is not a Solid is a warning,
  `mirror-not-solid`, as it makes no twin there. `symmetry` of Facets stays: it is a body even in itself, not a twin.
- One word, one meaning. Each word written before is still read, with a warning that names the word now:
  - The edges of a Solid are one family: `chamfer` cuts straight, `fillet` rounds; alone they take the edges all round the top and the
    bottom, with `Edges` the upright edges named, with `Top` and `Bottom` single edges there. `edge: round`, `cut`, `round`, `cutTop`,
    `cutBottom`, `roundTop` and `roundBottom` were their words before (`edge-word-before`), and no longer meet the block `Cut`.
  - A `Light` stands at its `elevation`, the degrees above the horizon, bindable as `height` was (`light-height`).
  - A `Ground` lies where its layout places it, `layout { position: 0, h, 0 }`, as `height` said before (`ground-height`).
  - A `Shape` drawn as a Symbol names it in `symbol`, as every other block does; `shape` names a form that is built in
    (`shape-names-symbol`).
  - A `Repeat` makes its cells in the `sequence` it says, as `order` did before, which is the stacking of a layout
    (`repeat-order`). In a Scene a Repeat that names its rows `y` is said, as they are `z` there (`repeat-y-in-scene`).
- A `style` says how a body looks. A word of its form written there, as `asset`, `symbol`, `sketch`, `chamfer` or a place, is
  still read and is a warning, `form-in-style`, that it belongs on the block, a place in its layout.

### Fixed

- A Mesh with its `asset` written in its style is drawn and no longer said to have none.

## [0.22.0] - 2026-11-23

### Added

- A document can take the place of the one that runs, while it runs: `runtime.check(sfl)` says whether it could, and what it would
  write to each source, and `runtime.replace(sfl)` does it. Registered sources and their listeners stay, as do the values of
  Parameters that the new document has by the same name and type, and the camera of a Scene of the same name. A document that cannot
  be read, or that writes a field the host does not allow, is not taken and the one before goes on.
- `viewer.setMeshMovingShadows(false)` takes the shadow of the sun away while the camera of a Scene is moved, by a hand or the wheel,
  and gives it back once the camera rests. A picture that moves stays calm so; on a large floor its shadows would shimmer.
- The viewer tells every step of a handle drag as `meshDrag`, with the place, the turn or the scale reached so far. `meshChange`
  still comes once, when the hand lets go.
- `createViewer({ shaderSurfacesOutside: true })` lays the canvases of shader surfaces under the drawing in every browser, to try
  the way the viewer takes on an iPhone.

### Changed

- The camera of a Scene comes much nearer than before: to a fiftieth of the distance it frames the whole stage from, where it
  stopped at a sixth. A hand-sized part of a large scene, as a box in a hall, can be looked at closely.

### Fixed

- On an iPhone, and in Safari, a shader surface stood at the wrong place, in the wrong size and over everything that came after it,
  as these browsers draw a canvas inside a drawing so. The viewer lays such canvases under the drawing there, each at its place and in
  its order, with what lies between them in between. Other browsers draw as before.
- A shader on a `Canvas` in a `Scene` is cut to the round corners of its shape, as it is in the drawing. Before, it filled the whole
  rectangle, and its corners stood out over the round edge.
- A text field that comes with a document that took the place of another can be typed in. Before, only the fields of the first
  document had an input.

## [0.21.0] - 2026-11-22

### Incompatible

- SFL 1.12 reads a handler as one change. Every right side reads the values from before the handler, and each source it writes is
  written once, at its end, with all of its fields. So `x <- x + 1` twice adds one, and a host that passes a write on, as to a device,
  never gets half of it. Up to 1.11 every line saw what the lines before it wrote. A handler whose line reads a field that an earlier
  line of it writes now reads the old value: a value that follows another in the same tick lags one tick behind, and a step that
  needs the new value, as the second half of a turn, has to work it out in its own line. Before, a host that took a value over only
  later had the first field written back to its old value.

### Added

- A record source can say which fields the document may write: `writable: [offset, gain]`, and `writable: []` for none. A handler or
  a control that writes any other field is an error when the document is read. Without it every field may be written, as before.
- A host can give a source a `writable` list of its own when it registers it. A write the host does not allow is an error, found when
  the source is registered, also when the document has no list, and the write is never made.
- A source the host registers can take writes field by field: `write(fields)` gets the fields a handler or a control changed, all of
  one handler in one call, and only those that changed. A source with only `set` still gets the whole record, once per handler.
- A write to a source that is not registered, or that has neither `write` nor `set`, gives a warning once. Before, it did nothing
  without a word.
- A property that stands on a block and in its style gives a warning. The one in the style counts, as it did before, and the warning
  says so.

### Fixed

- A picture rendered without a viewer, with `renderBound` or after `flush()`, shows what a Repeat makes from the rows of a table and
  what the values of Parameters change. Before, the document was made again only with the next frame, which such a picture never has.
- A second and a third `Light` in a Scene no longer give the warning that they do nothing, as they shine from the side since 0.20.6.
  Only a fourth one does.

## [0.20.6] - 2026-11-21

### Added

- A `Light` in a Scene takes `position: x, y, z` and is then a light at a place, as a lamp or a star: it shines from there in every direction, the same at every distance, so what stands around it has a lit side and a dark one. It casts no shadows, and `turn` and `height` say nothing for it. A Scene with such a light is not traced when it rests; it is drawn the plain way.
- `glow` on a `Light` with a position shows the light itself: a soft shine around its place, as wide as the number says in units of the world, in the color of the light, behind what stands before it.
- A `Scene` can hold more than one `Light`. The first is its sun. Up to two more shine from their side, each from its `turn` and `height` in its `color` and `intensity`, as a colored lamp beside the stage does. In the quick picture they cast no shadows; in the rendered still picture they do.
- A `Light` takes `ambientColor`: the color of the light of the sky, which fills the shadows. With a warm sun and a cool sky, lit sides and shaded sides differ in color and not only in brightness. How strong that light is stays with `ambient`.
- `Terrain` is a block of land in a `Scene`. Its top follows a picture of heights, named by `heights`: a grey picture, brighter where the land is higher, or a picture that holds metres in its channels, as open elevation data comes. `picture` is what lies on the top: the address of a picture, or the name of a `Canvas` of the Scene, whose drawing then lies on the land and not in the world as a surface of its own. `base` is how thick the block is under its lowest place, `detail` how many points its longer side has. It is placed, sized, turned and bound as a `Solid` is.
- A `Scene` takes `haze`: how much of what lies far away is lost in haze, from 0 to 1, growing from the near side of the scene to its far side. `hazeColor` is the color of that haze. The quick picture and the rendered still picture both show it.
- A `Scene` takes `zoom`: how many times nearer the camera starts than where all of the world fits the picture, so `zoom: 2` is twice as near. The wheel still changes it from there.
- A `Repeat` can run over the rows of a table: `each: house in city` makes one cell for every row of the DataSource `city` and calls that row `house`. In the Repeat `house.name` is the value of that field in this row, in a computed value, in a text, in `where`, and in what a handler writes, so each copy can say which row it is. `index` and `count` number the rows. `columns`, `rows` and `count` cannot stand beside `each`, the row cannot take a name that a cell, a parameter or a DataSource has, and a record has no rows to run over. A table without rows makes nothing, as when a document is drawn without its data; when the host gives the table other rows, the document is made again.

### Fixed

- A model that is still loading when its Scene is drawn anew is asked for again. Before, what had loaded for the earlier drawing was dropped and never asked for a second time, so the Scene stayed empty.

## [0.20.5] - 2026-11-15

### Added

- The shader program `cityMap` draws a map of a city that is made up as it is drawn, in the way of a map: thin lines on a calm ground. Every quarter has streets of its own turn and size, some winding, with a wider street every few; main roads bend along the borders of the quarters, with roundabouts where three of them meet, long highways sweep across with a soft glow and with ramps that leave and join them, a river runs across as a band with a shore, crossed by bridges with a deck and rails, and points of interest glow and breathe. Every line has one width however the map is bent, a hairline from afar that grows as the map is looked at closely. `streets`, `mains`, `roundabouts`, `highways`, `ramps`, `water` and `points` (0 to 1) say how much there is of each, and 0 leaves that kind out. `variety` (0 to 1) makes the quarters differ in size, `waterAngle` turns the river and `waterOffset` (-1 to 1) moves it across the map, `scale` sets the size of it all, `angle` turns the grids, `speed` is how fast the points breathe, and `seed` gives another city. `land`, `street`, `arterial`, `highway`, `waterColor` and `point` are its colors. It fills any shape, cut to its outline.

- The shader program `worn` gives a print the damage of old paper: ink flaked off down to the paper (`wear`), a net of coarse and fine cracks (`cracks`), up to three folds straight across (`folds`), brown stains with darker rims (`stains`), browned and frayed edges (`edge`) and thin broken scratches (`scratches`), each from 0 to 1. Its marks grow with the drawing, `scale` makes them larger or smaller, and `seed` gives another pattern. `paper`, `dark` and `stain` are its colors; on a light fill the cracks are dark, on a dark fill they show the paper. Like `grain` it takes every shape, cut to its outline.

## [0.20.4] - 2026-11-14

### Changed

- The grain of `grain` is uneven now, as a worn print has it. Its specks are round and of different sizes, they gather in patches (`clump`, 0 to 1, `0.7`) and a few larger ones come among them (`variety`, 0 to 1, `0.5`); `cloud` gives soft blotches, and `noise` (0 to 1, `0.5`) a random noise at every pixel under the specks. With `follow` (0 to 1, `0.6`) the specks lean light on a dark fill and dark on a light one. `amount` starts at `0.3`.
- Every shape takes the shader programs that fill a rectangle, cut to its outline: circles, ovals, triangles, trapezoids, parallelograms and the other drawn forms as symbols already did. So each area of a drawing can have a grain of its own strength.

## [0.20.3] - 2026-11-14

### Added

- The shader program `grain` gives a drawing the texture of printed paper. It draws only light and dark specks and a soft cloud of unevenness, and is clear between them, so a `rectangle` with it laid over a drawing leaves the drawing to be seen and roughens it. `amount` is how much grain there is (0 to 1, `0.18`), `size` the size of a speck in pixels of the screen (`1.5`), `light` the share of light specks (`0.5`), `cloud` how strong the slow unevenness is (`0.35`), `seed` another pattern, and `dark` and `bright` the colors of the specks. The specks keep their size however large the drawing is shown.
- A shape drawn from a `Symbol` takes the shader programs that fill a rectangle (as `grain`, `glassDots` or `silkFolds`), cut to its outline. A symbol made from a traced area of a picture so gets the texture of the print, and a glass or a light only within its form.

## [0.20.2] - 2026-11-13

### Changed

- An `Isometric` with no width, no height and no depth draws nothing. It drew a hull and faces of no size, which were not seen but made a large drawing heavy: a Repeat can now leave out a part of what it repeats by giving it no size.

## [0.20.1] - 2026-11-13

### Fixed

- A Scene with a ground of a color of its own, as in the dark studio, no longer goes black while it is turned or moved. The meshes lost the shade in their corners to the ground drawn before them, unless the ground also reflected.

## [0.20.0] - 2026-11-13

### Added

- A `Symbol` takes `Cut` and `Add`. Each has points of its own, or lays another symbol into a place with `symbol`, `at` and `size`. The result is an outline with holes, notches and parts added, for every place a symbol is used.
- `Solid` stands in a Scene, next to Mesh. It pulls a `Symbol` up into a body with exact edges: `size` is its width, height and depth, `chamfer` cuts the rim round its top and its bottom, and it is placed and painted like a Mesh. Without a symbol it is a block.
- A `Solid` takes `Cut`, `Add` and `Keep`. Each is a body of its own, pulled up from a `symbol` or a block, with a `layout` measured from the middle of the ground of the Solid. It is cut out, added, or what is kept is where both are. This is for cuts that do not run along the height: a bore from the side, a slanted top.
- The top of a `Solid` need not be its outline pulled straight up. `taper` draws it in, so the walls slope, and less than 0 widens it. `shift: x, z` moves it, so the body leans. `loft` names a Symbol whose outline the top is, and the walls run from the one to the other. All three work on `Cut`, `Add` and `Keep` too, and with chamfers and rounded rims.
- `walls` moves single walls of a `Solid` as planes, each as `[ring, corner, push, lean]`: pushed out (in, when less than 0) and leaned in by degrees (out, when less than 0). The corners follow, where the walls next to them meet, so a body gets faces at any angle. A wall that would push one next to it away goes only as far as the body holds.
- `environment: "studio-dark"` lights a Scene as a dark studio: a room near black, one large box above, a thin strip behind that draws the edges. A ground without a color of its own is then as dark as the room.
- The handles of a selected mesh turn it about each axis of the world with a ring of its own, red, green and blue, in steps of 5 degrees. The one point that turned it only about the upright is gone. The box round it carries `data-mesh-box`, so a host can leave it out.
- A `Solid` and `Facets` take bindings as a Mesh does: their colour, place, turn and scale follow a DataSource with `<-`. A Mesh, a Solid and Facets also take `onTap` and the other events of the pointer, so a part of a model in a Scene can be a button that writes to a DataSource.
- `Facets` stands in a Scene, next to Mesh and Solid. It is a body of flat faces between points in space, as a folded sheet is: `points` are the points, `faces` name the points each face runs round, with the outside on the left. `symmetry` mirrors it into its other half, `thickness` makes the sheet a shell, and `bevel` lays a narrow band along every edge that turns from one face to the next, so the edges catch the light. It is placed and painted like a Mesh.
- `solidOutlines` gives the bottom and the top of a Solid as they are built, and `solidOfAsset` reads a Solid from the name of its model, for tools that pick faces of it.
- `mirror: x` or `mirror: z` on a Solid makes it a second time on the other side of that plane of the Scene, turned over. The second one is named after the first, with `_mirror`.
- `roundTop`, `roundBottom`, `cutTop` and `cutBottom` on a Solid round or cut straight single edges of its top or its bottom, each named by the ring of its outline and the corner it starts at: `roundTop: [[0, 3, 0.1]]`.
- `round` and `cut` on a Solid round or cut straight single upright edges, each a corner of its outline: `round: [[0, 2, 0.1]]` rounds the third corner of the first ring with a radius of 0.1.
- `edge: round` on a Solid, or on what it is joined with, rounds its rims instead of cutting them straight, and `chamfer: top, bottom` gives the rim of its top and of its bottom each a width of its own.
- A Solid takes no wider chamfer than its outline can hold: a narrow web or a small hole gets less, so the rim never folds over itself, and none so wide that a hole in it closes.
- `viewer.meshPointAt(clientX, clientY, query?)` gives the point of the 3D world under a point of the screen, for drawing into a Scene. Without a query it is the point on the mesh there, with the name of that mesh. With `{ height }` it is the point on the level plane at that height, wherever the meshes are. The types are `MeshPoint` and `MeshPointQuery`.
- `viewer.setMeshDirectCamera(true)` is for a Scene that fills its page: the wheel moves the camera nearer or farther without Ctrl, and the right button moves it sideways.
- `viewer.setMeshSteadyCamera(true)` keeps the camera of a Scene where it is when meshes come and go. Turning it off frames the Scene again.
- `Sketch` stands in a Scene. It is a plane, placed and turned by its `layout`, with the shapes drawn on it: `Rect` with `at`, `size` and a `radius` for its corners, `Circle` with `at` and `radius`, and `Outline` with `points`, each of which may carry the radius its corner is rounded with as a third number. `on` names the Solid it lies on. A Sketch is not drawn. It is what bodies are made from.
- A `Solid` is made from a Sketch with `sketch`, the name of the Sketch, and `pick`, a list of points on its plane, each in a piece of it. The pieces are taken together as the outline, `height` says how far it is pulled up, and the Solid stands on the plane of the Sketch, turned with it. Its own `position` moves it from there. Without `pick` it is all the shapes together. So a body follows its Sketch when that is changed.
- `viewer.meshEdges(id)` gives the edges of a mesh as it stands in the world: where two of its faces meet at an angle, and where a face ends. A rounding shows only where it starts and ends.
- `viewer.meshPlace(id)` tells where a mesh stands right now, also while it is dragged.
- `viewer.setMeshGroup(ids)` names meshes of a Scene that move together. Dragging one of them takes the others along by the same step while it is dragged.
- `viewer.meshCamera()` tells where the camera of a Scene looks from and at, and `viewer.setMeshCamera({ orbit, target }, { animate })` turns it there: to look straight at a face, or to put a view back. The type is `MeshCamera`.
- A Scene with no mesh in it has a camera all the same, looking at a space four units wide, so its ground is drawn and `meshPointAt` answers on it.
- `viewer.setMeshPlainShadows(false)` leaves the shadows of the environment out of the picture of a Scene that is not traced, as while it moves. Only the traced picture has them. The ground keeps one soft, pale shadow under what stands on it, the same while the picture moves and at rest.
- `viewer.setMeshTracing(false)` shows only the quick picture of a Scene, without tracing the still one.
- `viewer.meshPointOnScreen(point)` is the other way round: where a point of the 3D world is on the screen.

### Fixed

- A Scene with a Canvas that runs a shader is traced too. While its still picture is refined, the shader holds at the moment the picture began, so the picture is sharp; not traced, the shader goes on as before.
- A Scene releases the models its document no longer names. It kept every model it had ever loaded.
- Turning the tracing of a Scene on or off starts its still picture over, so the change shows at once and not only after the view has moved.
- While a Scene is turned or moved, the soft edges of its shadows and the shade in its corners no longer show as grain.
- The still picture of a Scene is shown once it is smooth. It showed after a few frames, as grain that then cleared.
- A traced picture of a Scene shows the grid as the plain one does.
- The shadows of the light of the environment in a traced picture are smooth. They showed in bands, one for each light the frames took.
- A Scene that is turned or moved looks nearer to how it looks at rest: the shadow that stands for the light of the environment is as strong as that light is one-sided, and the shade on the ground round what stands there counts for less.
- The arrows and the rings that move and turn what is selected in a Scene keep one size on the screen. They were sized from the box round it, so they grew while it was turned.
- A Canvas in a traced picture looks as it does while the Scene moves: sharp, in its own colors, its text as thin as it is. It was mixed among the light and turned into screen colors a second time, so its text came out bold and soft and a shader on it pale.

## [0.19.0] - 2026-11-11

### Added

- A Scene can be lit by the world around it: `environment: "studio"` for a room that comes with the viewer, or the address of a picture of the surroundings, as an `.hdr` file or an ordinary picture. `environmentTurn` turns it, and it adds ambient occlusion.
- `exposure` on a Scene makes the picture brighter or darker in stops.
- `softness` on a Light sets how wide the edges of its shadows are. Shadows widen with the distance to what casts them.
- A `Ground` block in a Scene is its floor, with `height`, `color`, `reflection` and `roughness`. Without a color only its shadows and reflections show.
- `transmission` and `ior` in the style of a Mesh make glass and other clear materials.
- When the camera of a Scene rests, the viewer refines the picture: with an environment it works out the light from all around, and a Scene of solid meshes is path traced, with soft shadows, rough reflections, glass that bends light, and Canvas surfaces as sharp as while the picture moves. The grain is smoothed away after a few frames.
- While a Scene is edited, its floor shows a grid. Ctrl with the wheel zooms the camera, and Ctrl or the middle button with a drag moves it.

### Fixed

- The ground of a Scene stays where it is when a mesh is lifted.
- A Scene has one shadow of its environment, the same while it moves and when it is still, and the still picture starts again after every drag.

## [0.18.1] - 2026-11-08

### Changed

- The viewer reads a new drawing about three times as fast, and leaves an element alone when its attributes are the same. A control that makes a large drawing again follows the pointer about a quarter faster.

## [0.18.0] - 2026-11-08

### Added

- A `Parameters` block is a record source with the name of the block (SFL 1.11). Its plain numbers are its fields: bindings read them with `<-`, and a component writes them with `<->`.
- When a field of a Parameters block changes, the runtime makes the document again with the new value, with every Repeat, computed parameter and binding, at most once a frame.
- The viewer shows a pointer cursor over a control that can be taken.

### Changed

- A Parameters block and a DataSource with the same name are reported as `duplicate-data-source`.

## [0.17.1] - 2026-11-02

### Fixed

- `sfl 1.10` counts as later than `sfl 1.9`, so the lines of a Model that do nothing are reported there too.

## [0.17.0] - 2026-11-02

### Added

- The shader programs `iridescentOrb`, `pointSphere`, `horizonGlow` and `lightStreaks`.
- `glassRefraction` on a rectangle or rounded rectangle is a pane of frosted glass, with the corners of its shape, and `distortion` makes it uneven.
- Shaders that read their backdrop also see the shaders behind them, live.
- `textField`, a component to type in. In the viewer it holds a real input of the browser, and it has the events `onFocus`, `onBlur` and `onSubmit`.
- Binding expressions have `left(text, count)`, `length(text)` and `contains(text, part)`.
- Bindings reach further: `x`, `y`, `width`, `height` and `visible` on a Shape, Text and Image, `stroke`, `opacity` and `visible` on a Path, and `visible`, `x` and `y` on a Component.
- The shader program `pulseLine`, a heartbeat that is written live by a running head.
- `glow` and `glowColor` in the style of a Path let it shine softly around itself.
- `transition` in the style of a Shape, Text or Path lets a bound change take that many milliseconds.

### Fixed

- `opacity` on a Text now reaches its letters.
- `buildBindingGraph` reads a document with its Repeats made, so `col` and `row` in a binding are no error.

## [0.16.0] - 2026-11-02

### Added

- SFL 1.9: the blocks `Scene`, `Mesh`, `Canvas` and `Light`.
- The block `Mesh` in a `Model` draws a GLB or glTF file with WebGL2. Its layout has `position`, `rotation` and `scale` in three axes, its style `color`, `opacity`, `roughness` and `metallic`, and all of them can be bound to data, in the layout as `rotationY`, `positionX` and so on.
- The block `Scene` in a `Model` holds a 3D world with a place, a size and a camera (`orbit`). A viewer drags it to orbit, a click selects a mesh, and its handles move, turn and scale it, with `meshSelect`, `meshChange` and `applyMeshChange`.
- The block `Canvas` in a `Scene` is a flat surface in that world, with ordinary SFL on it. It is drawn as a texture, so meshes hide it and it casts a shadow. Shaders on it run in the 3D context, between what lies under and over them. Sliders and other components on it work with the pointer, its position, rotation and scale can be bound, and its handles write to its layout.
- `anchor` and `anchorAt` make any 2D object follow a point of a mesh, so a component can hang on it.
- `shadow: true` on a `Scene` switches on all shadows: on the ground and of meshes on each other. Surfaces reflect a soft room worked out in the shader.
- `order` in the layout of a `Scene` puts it above or under the 2D objects. Without it the stage stays under them.
- A bound value of a `Mesh` reaches the stage directly through the new `setMeshValue` of the viewer, without a new drawing of the SVG.
- A third handle scales a mesh, and `applyMeshChange` and `meshChange` carry `scale`.
- An anchored object fades while a mesh stands between it and the camera.
- The viewer option `resolveAsset` decides what address an asset is loaded from, or that it is not loaded. By default only http, https, blob and data addresses and relative paths load.
- The viewer event `meshError` reports a file that could not be loaded.
- The reader of a `Mesh` also takes STL and OBJ, told by what is in the file. Of glTF it now also uses normal, metallic and roughness, occlusion and emissive maps, and it honours the samplers of a texture.
- `setMeshEditing` of the viewer switches off selection and handles in a `Scene`, for trying it out. On a `Canvas` a second click selects an object, which can then be moved and resized there, with the event `meshObjectChange` and `applyMeshObjectChange`.
- `setMeshFlags` and `selectMeshItem` of the viewer let a host hide, lock and select what is in a `Scene`.
- The block `Light` in a `Scene` is its sun, with `turn`, `height`, `color`, `intensity` and `ambient`, all of which can be bound. The sky and the floor in reflections follow it, so a low sun is warm all over. Colors go through a filmic curve.
- The stage draws only the part of itself on the screen, so it stays sharp at any zoom.

## [0.15.0] - 2026-11-01

### Added

- SFL 1.8: the block `Parameters` names the numbers of a document. They count in every computed value, in the grid of a `Repeat`, in points of a list and in texts, and a `Use` can name them as values.
- Inside a `Repeat`, a `Template` or a document with `Parameters`, a binding can use their names, so every cell can have a threshold of its own.
- A click picks a point of a selected path, and Shift adds more. Picked points move together, follow the arrow keys and can be deleted.
- While a path is drawn it snaps to the points of other paths. From an end of an open path the drawing goes on as that path, and `pathDrawComplete` then has `continues` and all of its points.
- `pathPointChange` can carry `cornerRadii` when points came or went.
- `startDimensionDraw` places a `Dimension` with three clicks. Its points catch corners, edge middles and path points, and `dimensionDrawComplete` reports the result.
- A `Dimension` can be selected, moved and deleted. A selected one has a handle on each measured point and on its line, and `dimensionChange` with `applyDimensionChange` writes the result.
- A selected path has a small handle in the middle of each section, which adds a point there by a click or a drag.
- A drawing that reaches an end of another open path joins both into one path (`pathDrawComplete` then has `absorbs`). One that reaches the other end of its own path closes it.

### Changed

- The height arrow of a selected isometric object sits on its roof and points up. The foot stays where it is while the object is dragged taller.

### Fixed

- A name of a `Repeat` alone in a list, as in `[wx, 10]`, was dropped without a word. It now stands for its value.
- Formatting kept `Parameters`, `Repeat` and `Template` in alphabetical order, which could put a value before the name it uses. Their lines now stay as written.

## [0.14.0] - 2026-11-01

### Added

- `cornerRadii` on a `Path` gives each corner of a straight path its own radius, by the index of its point.
- A selected straight path has a handle inside each corner, and the event `pathCornerChange` reports the new radii.
- In the viewer a line without a fill can be taken 7 pixels to each side of it, at any zoom.

### Changed

- **Rendered output:** a rounded corner of a `Path` is now a circular arc of that radius. It was a curve that touched its sides but was not part of a circle.

### Fixed

- A rounded path keeps its corners while one of its points is dragged.

## [0.13.1] - 2026-11-01

### Added

- `data-sf-snap-grid="square:N"` on the svg snaps moving, resizing and path points to a square grid. On each axis the nearer of a grid line and a guide of another object wins.

## [0.13.0] - 2026-11-01

### Added

- `cornerRadius` on a `Path` rounds the corners of a straight path, each as far as its two sides allow.

## [0.12.3] - 2026-10-31

### Added

- `pulse` and `bpm` on the shader `glowCard`, which make its light beat like a heart.
- `lowColor` and `highColor` on the shader `plasmaGauge` and on a `tickScale`. The gauge takes the color of its value between the two, and the lit ticks run from the one to the other along the scale.

## [0.12.2] - 2026-10-31

### Fixed

- A `tickScale` on a full circle no longer splits its first tick in two halves with different colors.

## [0.12.1] - 2026-10-31

### Fixed

- An object in a `Screen` can be dragged beyond its edge. In a frame it still stays inside.

## [0.12.0] - 2026-10-31

### Added

- The block `Screen` of sfl 1.7, a container with a position and a size that shows nothing but its area unless the code gives it a `fill`, a `stroke`, a label or a shadow. It carries an optional `device`, and with `clip: true` what lies inside is cut at its edge. Positions inside it are relative to it, and a document can hold several.
- A warning for `device`, `screen`, `screenColor` and `at` on a `Model` from sfl 1.7 on. Up to sfl 1.6 they stay valid.

### Fixed

- Only the main mouse button selects. The right button no longer replaces a selection of several objects.

## [0.11.4] - 2026-10-31

### Fixed

- `removeCanvasObject` also removes a `Group` that holds no object any more, and any group around it that is left empty by that.

## [0.11.3] - 2026-10-31

### Fixed

- `cornerRadius` rounds an `Image` that names no `shape`.

### Added

- Smart snap keeps gaps equal: an object that is moved in a row snaps halfway between its neighbors, or as far from a neighbor as two others of the row are from each other, and guides show the gaps.

## [0.11.2] - 2026-10-31

### Fixed

- `applyMoveChanges` skips an object whose frame moves in the same drag. Its position is relative to the frame, so it moved twice before.

## [0.11.1] - 2026-10-30

### Added

- `applyMoveChanges` writes the objects of one drag at once and reads the document one time.
- The color popover has a pipette next to the hex field, in browsers that offer the EyeDropper API.

### Fixed

- A `Text` is picked and dragged by its whole box, not only by its letters. The rendered SVG of a text changes by a `pointer-events` attribute.
- An `Image` follows the pointer while it is resized, instead of jumping to its new size at the end.

## [0.11.0] - 2026-10-28

### Added

- The component `hand`, a hand of a clock or a gauge. It turns about the middle of its box, clockwise from the top, by `value / max` of a full circle, so every hand of a face has the same box and the same pivot. `length`, `tail` and `gap` are shares of the radius, `width` and `taper` give its shape, and `color`, `root`, `fade` and `tipFade` give a gradient along it, as the tail of a comet. `tipFade` dissolves it towards its tip, and `fade` towards its root or, with a `tail`, towards the end of the tail. `soft` makes it a trail of light that runs out from the pivot, of three blurred layers that are brightest at the pivot (a wide short glow, a tapering body and a thin core), and `bloom` puts a blurred light under a crisp hand that is brightest at the pivot and runs out along the hand. `glow` is a light round it, and `hub` with `hubFill` and `hubRing` is a cap on the pivot. It is drawn as SVG, without a shader. It has no interaction.
- The shader program `waves`, a round face of layered waves that drift. Its parameters are `layers`, `level`, `amplitude`, `frequency`, `tilt`, `softness`, `edge`, `shade`, `glow`, `vignette`, `grain`, `speed` and `intensity`, with the colors `color`, `accent`, `cool` and `highlight`. It needs a `circle` or an `oval`.
- The shader program `vortex`, a round face of soft rings around a dark eye. Its parameters are `rings`, `ringWidth`, `variation`, `twist`, `arms`, `wobble`, `offsetX`, `offsetY`, `squash`, `eye`, `angle`, `spread`, `glow`, `gloss`, `glossHeight`, `vignette`, `grain`, `speed` and `intensity`, with the colors `color`, `accent` and `cool`. It needs a `circle` or an `oval`.

- The block `Image`, a picture on the canvas. `src` is the address of the file, `fit` is `cover`, `contain` or `fill`, and `imageSize` with `crop` (both in pixels of the file) show only a part of it. It moves, scales, turns and layers like a shape, and `shape`, `cornerRadius`, `stroke`, `opacity`, `blur` and `blend` work on it. `insertCanvasObject` takes the kind `image`.

### Changed

- A shader surface is no longer built again when the drawing is patched. It keeps its compiled program and takes the new parameters, so a slider that moves a parameter and a source that changes every second do not compile the shader each time. A shader that replaces the fill of its shape (`tickScale`, `ruler`, `button`, `plasmaGauge`, `reactivePanel`, `smearOrb`, `chromaticGlassPlate`) is still built again.

## [0.10.0] - 2026-10-28

### Added

- The `Template` and `Use` blocks describe blocks once and set them again and again. A `Template` holds the blocks, and its own properties are the parameters with their default values, as `color: "#c4315f"`. A `Use` names the Template after the colon, as in `Use oak : tree`, and gives `at` for the place and a value for any parameter. In the blocks of the Template, `x` and `y` are the place of the Use, the parameters are names, and the computed values of `Repeat` work, so `size: 12, height * 1.6, 12` is valid. The blocks that a Use makes are named after it, as `oak_trunk`. A `Use` can be in a `Repeat`, so a wood is a Repeat of Uses, and a Template can use another one up to four deep. Both are worked out when a document is read, as `Repeat` is, and the text is not changed. Removing a block that a Use made removes the Use, or the cell of the Repeat that holds it.

## [0.9.3] - 2026-10-28

### Fixed

- A block that a `Repeat` made could be selected but not removed, as it has no lines of its own and the removal found nothing to cut. `removeCanvasObject` now keeps the cell of that block out of the Repeat, by adding it to the `where` of the Repeat, so the block and the other blocks of that cell are gone and every other cell is as it was. Moving, resizing and styling a made block still change nothing, as they have to change the Repeat.

### Changed

- The language is version 1.6, which is the version that has the `Repeat` block. Documents that declare an earlier version are read as before, as the reader takes the version number as it is written.

## [0.9.2] - 2026-10-28

### Added

- A document that uses one name for two objects, or two links, now has a `duplicate-name` warning. Two Repeat blocks that make blocks from templates of the same name cause it too, because each makes a block `name_0_0`.

### Fixed

- A document that has two blocks of the same name left the second of them behind in the viewer when the source was changed to another document, as ghost shapes that were not part of the new document. The viewer now matches elements of one id one by one, so every one is patched, kept or dropped, and what is on the canvas is always what a fresh render of the source has.

## [0.9.1] - 2026-10-28

### Fixed

- The view of a document that fits to its content no longer counts what a frame with `clip` cuts off. A poster in a clipping frame, with a scene that runs past its edge, was shown very small because the view was fitted to the whole scene. It is now fitted to the frame. A frame that is turned is not yet taken into account.

## [0.9.0] - 2026-10-28

### Added

- The `Repeat` block puts the blocks in it on a grid, one set for every cell, so a scene of hundreds of equal parts is a few lines. `columns` and `rows` (or `count`) set the grid, `step` the distance between cells and `origin` where it starts. In the blocks inside, a value can be computed: `col`, `row`, `index`, `x` and `y` are the cell, and `+ - * /`, comparisons, `floor`, `round`, `abs`, `min`, `max`, `sin`, `cos`, `sqrt`, `when(condition, a, b)`, `random(low, high)` and `pick(a, b, c)` work out the rest, as in `position: (x - y) * 0.866, (x + y) * 0.5` and `fill: pick("#79b04c", "#6aa84a")`. `seed` makes `random` and `pick` give the same result every time, `jitter` shifts every cell by up to that many units, `chance` keeps only that share of the cells, `where` keeps the cells for which an expression is true, and `order: diagonal` makes the cells from the back to the front of an isometric scene. Any other computed property of the Repeat is a name for the blocks in it, like a height worked out once. `mix(color, color, amount)` blends two colors and `shade(color, factor)` makes one lighter or darker, and `exp`, `pow` and `dist` give soft patches of color. A Repeat is turned into plain blocks when a document is read. The text is not changed, and a document without a Repeat reads exactly as before.
- `seams: false` in the style of an `Isometric` block leaves out the light lines along the edges of its box, so a scene of many blocks has no outlines. They are drawn unless it is `false`.
- `blend` in the style of a `Shape` sets how it mixes with what lies under it: `multiply`, `screen`, `overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`, `hue`, `saturation`, `color` or `luminosity`. With `multiply`, layers of colored glass darken each other where they overlap, as in a print. Left out, a shape covers what is under it.
- The shader program `glassDots` fills a circle with an uneven cloud of color whose edge bleeds out into the dark, and lays a grid of round glass dots over it. Every dot is a lens with a gradient of its own: it is lighter on the side that faces the middle and darker on the side that faces out, and the dots near the edge of the cloud are nearly black on their outer side. The cloud runs through `colorA` (light side), `colorB` (base), `colorC` (cool side) and `colorD` (hot patch), with a glow in `rimColor` around it. `spread`, `warp` and `glow` set how far the cloud reaches, how uneven its edge is and how strong the glow is, `lens` the darkening of the dots, and `dots`, `dotSize`, `stagger`, `angle`, `grain`, `intensity` and `speed` the rest. `sphere` is an extra: it wraps the grid round a ball, so the dots turn to ellipses toward the rim, lined up to the middle. It is `0` (flat) by default. The shader draws its own rectangle, so it also works on a `rectangle` or a `rounded_rectangle`, where the dots run on over the whole surface and some lie wholly outside the cloud: `scatter` is how many of them are drawn there, in the dark glow color. On a circle the picture ends at the edge of the circle, unless `round` is `0`.
- `clip: true` in the style of a `Container` of `kind: frame` cuts everything that sits in it at the edge of the frame, with its rounded corners. It works for turned shapes too. Text is not cut, because a text has no style to carry the clip.
- `blur` in the style of a `Shape` softens the whole shape. It is the spread in pixels, and `0` or no value keeps the edge sharp. A blurred shape keeps room around it, so the soft edge is not cut off.

## [0.8.0] - 2026-10-28

### Added

- The shader program `glowCard`, the surface of a card: dark glass with a thin edge and colored lights low in the card that curl like smoke, fade out from the side set by `angle` and turn white at that edge, with grit in the lit parts. Parameters are `colorA`, `colorB`, `colorC`, `baseColor`, `glowHeight`, `glowSpread`, `angle`, `core`, `rim`, `grain`, `warp`, `intensity`, `cornerRadius` and `speed`. It draws its own rectangle.
- The names and the color bar of a heatmap can stand on any side of its grid. `rowLabelSide` is `left` or `right`, `columnLabelSide` is `top` or `bottom`, and `legendSide` is `top`, `bottom`, `left` or `right`. `legendGap` sets the distance between the grid and the color bar, and `axisLabelSpace` sets how much room the names get beside the data. Left out, the room is as much as the longest name needs. The names of a heatmap follow the font, size and color of the axis.
- `xLabelGap` and `yLabelGap` set how far the labels stand from the graphic, in pixels, along the x axis and along the y axis.
- `titleAlign` and `axisLabelAlign` align the title over a chart and the names beside the data to `left`, `center` or `right`.
- `axisLabelAngle` stands the labels of heatmap columns, bar categories and boxplot boxes up, from `0` for flat to `90` for upright.
- `data-sf-snap-distance` on the svg sets in pixels how close a shape has to come to another before it snaps. Without it the distance stays 20.
- Round charts (`pie`, `radar`, `radial`, `radialBar` and `polarArea`) keep their proportions while they are resized, and any shape does while Shift is held.

## [0.7.0] - 2026-10-25

### Added

- The components `slider`, `progress` and `segmented`. A `slider` takes a value between `min` and `max` from the pointer, in steps of `step` if set. A `progress` shows a value as a bar or, with `variant: "ring"`, as a ring, and can write the share or the value into itself with `display`. A `segmented` shows the labels of `options`, separated by commas, and its value is the number of the chosen one, counted from 0.
- Three shader programs for backgrounds, which draw a rectangle or a rounded rectangle of their own, as `reactivePanel` does. `ledMatrix` is a wall of small pill-shaped lights with a glow that rises and drifts. `lightBand` is a band of light with a glow that runs through three colors. `silkFolds` is a folded cloth of satin with thin bright edges. Each one has `cornerRadius`, as a share of the shorter side, and `speed`, where 0 gives a still picture. `ledMatrix` and `silkFolds` react to the pointer, and `reaction` sets how strongly. On `ledMatrix` the places the pointer has been dim down behind it, and `trail` is how many seconds that takes. `pointerSize` sets how wide that stripe is. Its light can be moved with `originX` and `originY`, sized with `spread` and put out with 0, and `drift` sets how far it sways.
- A shader program can read `uWake`, 16 places the pointer has been over its surface, each as x, y and how much of it is left, when it has a number parameter `trail`, the seconds a place takes to fade out.
- A shader program can read `uPointer`, where the pointer is over its surface from 0 to 1 and counted from the lower left, and `uHover`, which glides to 1 while the pointer is over the surface and back to 0 when it leaves.
- The component `range`, a slider with two thumbs. `value` is the lower end and `valueEnd` the upper end, and both can be bound with `<->`, each to a field of its own. The nearer thumb follows the pointer, and the thumbs do not pass each other. It takes the `variant`, `direction` and `ticks` of the slider. Its interaction is `range`.
- `valueEnd` is a bindable property of a component that has a number property of that name. `runtime.slide(id, x, y)` takes the position as fractions of the width and the height.
- `componentTypes()` is exported from the main entry.
- `category` on a component descriptor, and `COMPONENT_CATEGORIES`, the list of the shelves a component is filed on: actions, selection, value input, text input, indicators, instruments, navigation and containers. The built-in components name their shelf.
- The component `knob`, a dial with an arc that fills up to the value. The pointer sets the value by its angle round the dial, between `min` and `max`, in steps of `step`. `start` and `sweep` set where the arc begins and how far it runs, and `display`, `thickness`, `face` and `dot` style it. Its interaction is `turn`.
- `direction: "vertical"` on a `slider` and on a `progress` bar stands them upright, and they fill from below. `ticks` on a `slider` draws that many marks along it, the two ends included, and `tickColor` colors them.
- `variant: "field"` on a `slider` draws a field that fills up to the value, with a thin handle at its end, the `label` at the left and the value at the right (`display` is `value`, `percent` or `none`). `surface`, `fill`, `radius`, `textColor` and `fontSize` style it.
- The component interactions `slide` and `pick`, and `runtime.slide(id, fraction)` on a binding runtime, which turns a position along the width of a component into its value.
- `animate` on `switch`, `checkbox`, `toggleButton` and `button`, and on the new components. It is the number of milliseconds a change of position, size, color or opacity takes to show. The default is 160 for the first four, 0 for `slider`, 300 for `progress` and 200 for `segmented`. A scene style can carry the same as `transition`, and the viewer patches the elements in place, so the browser does the animation.
- The shader program `reactivePanel` draws a rounded panel that can send light into the scene and receive it. A panel with `emission` lights the edges of the panels near it on the side that faces it. `reception` sets how much a panel takes in, `emitterFill`, `grain` and `grainScale` light and texture the inside of an emitter, and `glowRadius`, `borderWidth` and `cornerRadius` shape the glow and the border.
- `surfacePadding` on a `Shader` adds room around the shape for an outer glow, in canvas units. It is not a parameter of the program.
- A shader on a `rectangle` or a `rounded_rectangle` is drawn when its program draws a rectangle of its own. Today that is `reactivePanel`. Every other program still needs a `circle` or an `oval`.
- `self.id` in an expression is the id of the element the expression belongs to. In a binding of a `Shader` it is read separately for every shape that uses the shader, so one shader can light the tapped panel and no other. In an element handler it is the element that was pressed, so `onTap: glow.active <- self.id` works for any number of elements.

### Changed

- Every shader surface in the SVG carries `data-sf-shader-padding`, `0` when there is no padding.

## [0.6.0] - 2026-10-22

### Added

- An `Isometric` block takes a `symbol`. The outline of the `Symbol` is extruded by the height, and every wall that faces the viewer is shaded on its own. It works for any closed outline of three or more points that does not cross itself.
- `cornerRadius` in the style of an `Isometric` block rounds the vertical edges of the box or of an extruded symbol.
- `shape: sphere` draws an `Isometric` block as a shaded ball that sits in the center of its box.
- A point of a `Path` or a `Symbol` can carry a third value, its own tension. `0` makes the point a corner, so one outline can mix corners and curves. A point without one takes the `tension` of the whole path.
- `pathToSymbol()` turns a `Path` into a `Symbol`, and `symbolToPath()` turns it back. `pathBounds()` and `flattenPath()` give the box of a path and the points of its curve as short straight edges. The types `PathFrame`, `PathPoint` and `PathSymbol` are exported.
- The `Dimension` block draws a measure line with an arrow at each end, extension lines and a label. `start` and `end` are the two measured points, and `offset` is the distance of the line, positive to the left of the direction. Without `text` the label is the measured length, rounded to one decimal place, followed by `unit`. `isDimensionObject()` and the types `Dimension` and `SflDimensionObject` are exported, and `RenderInput` takes `dimensions`.

### Changed

- Moving a path through `applyMoveChange` keeps the tension of its points.
- An `Isometric` block with a `symbol` that has curved points uses the curve as many short straight edges.

## [0.5.0] - 2026-10-18

### Added

- The entry `stickyflow/binding` with `createDataSource`, `createBindingRuntime`, `buildBindingGraph`, `renderBound` and `interactiveElements`. The same names stay exported from `stickyflow` for now.
- The components `switch`, `checkbox`, `toggleButton` and `button`. A switch, a checkbox and a toggle button hold a boolean value, a button fires `onTap`. They are drawn from scene nodes, so they render without a DOM, and they carry `role`, `aria-checked` or `aria-pressed` and `aria-disabled`.
- `value: <-> source.field` binds the value of a component to a field of a record source in both directions. A change by the user writes the field. A value bound with `<-` cannot be changed by the user.
- `onChange` runs when the user changes the value of a component. A binding or another handler never fires it.
- The states `focused` and `value` of a component are readable in expressions, and `disabled` can be set and bound. `runtime.change(id, value)` and `runtime.activate(id)` do from code what a tap and the keyboard do.
- `onTap` also fires when a component that can take focus is activated with Enter or Space. `connectInteraction` handles focus and the keyboard.
- `defineComponent()` adds a component type from outside the library, with its description and its drawing. `getComponentDescriptor()` reads a description.
- A type of component that is not known draws a dashed placeholder with its name, and is reported as before.

### Changed

- The `Widget` block is now called `Component`. Both names are read, so existing documents render as before. The types follow the new name (`Component`, `ComponentType`, `RollingNumberComponent`, `TickScaleComponent`, `RulerComponent`) and `viewer.setComponentValue()` replaces `viewer.setWidgetValue()`. `RenderInput` takes `components`. The old names remain as aliases for now.
- The diagnostic `unsupported-widget-type` is now `unsupported-component-type`.
- `sflToRenderInput()` returns the components as `components` and no longer as `widgets`. `BoundProperty.ownerKind` is `'Component'` for a `Component` and for a `Widget` block, and a binding is keyed `Component.value`.
- `Component` now also covers components that are not one of the three built-in types. Narrow with `isGenericComponent()` before reading `parameters` or `style`.
- The component types are listed in one place, `COMPONENT_TYPES`, as the shape and chart types are, and no longer repeated in the code that reads them.

### Fixed

- The number next to the knob of a ruler fades to the `peak` color and no longer always to white, so it stays readable on a light canvas.

The DOM contract is unchanged. The attributes `data-sf-widget*`, the role `widget` and the scene ids keep their names.

## [0.4.0] - 2026-10-17

### Added

- `applyQuickDuplicateChange(source, event, { shapeId, linkId, gap? })` in `stickyflow/interaction` carries out a quick duplicate. It adds a copy of the object with its look, beyond the edge that was dragged, and a link to it that looks like the other links of the document. For an isometric object it adds a copy and a connection between the touching faces. The ids come from the caller, and `gap` is 200 for a shape and 40 for an isometric object by default.

## [0.3.0] - 2026-10-17

### Added

- Arrow keys move the selected objects by 1 unit, Shift by 10, through the existing `moveChange` event.
- The color picker has an alpha slider for solid colors and for every gradient stop. A transparent color is written as `rgba(r, g, b, a)`, and `rgba()` and `#rrggbbaa` fills are read back into the picker.
- `fontSize` on the rollingNumber widget sets the digit size. Without it the size still follows the box.
- `peak` on the ruler widget sets the color the ticks at the knob fade to. The default stays white.
- `pointSize`, `pointOpacity`, `pointStrokeWidth` and `pointStrokeColor` on scatter charts set the dots. The dots used to be fixed at a radius of 4.
- `scale`, `hexGap`, `hexStrokeWidth`, `hexStrokeColor` and `hexMinOpacity` on hexbin charts. A `scale` ramp colors every cell by its density. Without these a hexbin chart is drawn as before.
- `radarStrokeWidth`, `radarPointSize` and `radarSpokes` on radar and radial charts set the outline, the corner dots and the spokes, and `radarTension` sets how round a radial chart curves. A width or size of 0 leaves the outline or the dots out. Without them both charts are drawn as before.
- `ringTrackOpacity`, `ringCap`, `ringStartAngle` and `ringSweep` on radialBar charts set the track, the ends of the rings and where the rings start and how far they go around. A `ringSweep` below 360 gives a gauge. Without them the chart is drawn as before.
- `pieStartAngle`, `pieStroke` and `pieStrokeWidth` now also work on polarArea charts, and `polarTrackOpacity`, `polarTrackStroke`, `polarTrackStrokeWidth` and `polarTrackDash` style the track behind the wedges, `polarRings` draws reference rings at the axis ticks, `polarNameSize`, `polarValueSize` and `polarValueFirst` set the size and order of the label in a wedge, and `polarOutsideLabels` puts the label of a wedge that is too small for it next to the wedge.
- `boxWhiskerWidth`, `boxWhiskerColor` (a color or `series`), `boxMedianWidth`, `boxMedianColor`, `boxCapSize`, `boxPointSize`, `boxPointOpacity` and `boxJitter` on boxplot charts set the whiskers, the median line, the caps and the sample dots. Without them the chart is drawn as before. Without them the chart is drawn as before.
- `cellShape` (`square` or `circle`), `cellStrokeColor`, `cellStrokeWidth`, `cellValueSize` and `cellValueColor` on heatmap charts set the cells and the numbers in them. Without them the chart is drawn as before.
- `tileStrokeColor`, `tileStrokeWidth`, `tileLabelSize`, `tileValueSize`, `tileTextColor`, `tileLabelPadding`, `showTileValues` and `headerHeight` on treemap charts set the tile border, the text in the tiles and the group headers. Without them the chart is drawn as before.
- `mekkoColumnGap`, `mekkoSegmentGap`, `mekkoRoundAll`, `mekkoSegmentStrokeColor`, `mekkoSegmentStrokeWidth`, `mekkoLabelSize`, `mekkoValueSize`, `mekkoTextColor`, `showMekkoTotals` and `mekkoValueFormat` (`value` or `percent`) on mekko charts set the gaps, the segment border, the text in the segments and the totals above the columns. A segment name that is wider than its column ends with an ellipsis. Without these a mekko chart is drawn as before.
- `sankeyNodeWidth`, `sankeyNodeGap`, `sankeyLinkOpacity`, `sankeyLinkCurve` and `sankeyLabelSize` on sankey charts set the width of the nodes, the space between them, the opacity and the curve of the links and the size of the labels. Without them the chart is drawn as before.
- `customConnectorWidth`, `customConnectorOpacity`, `customConnectorDash`, `customBeforeFill`, `customBeforeStroke`, `customBeforeStrokeWidth`, `customLabelSize` and `customLabelColor` on custom charts with `connectPoints` set the connectors, the hollow first point and the row labels. Without them the chart is drawn as before.

### Changed

- The quick duplicate buttons are smaller: the radius is 6 px instead of 8 and the plus is smaller to match.
- The tabs of the color picker follow the segmented style of the panels, and its accent color is neutral instead of purple. The checkerboard behind the alpha slider follows the theme.

### Fixed

- A treemap tile name that is wider than its tile ends with an ellipsis, and a number that does not fit is left out. Before, the text ran over the edge of the tile.
- Panning and zooming follow the pointer exactly when the canvas and the visible area have different aspect ratios. Panning used to lag behind the cursor, and the zoom anchor drifted.
- A large `pieCornerRadius` no longer folds the corners of small slices and wedges into loops. The radius is limited to what the slice can hold.
- A `tickScale` widget can be clicked, selected and moved on the canvas. Its shader surface no longer ignores the pointer.

## [0.2.0] - 2026-10-15

### Added

- **Data binding.** A document can declare `DataSource` blocks with typed fields
  and bind properties to them with `key: <- expression`. The runtime
  (`createBindingRuntime`, `renderBound`, `createDataSource`) validates the
  bindings against the declared types, re-renders only what changed, and reports
  problems as diagnostics. Expressions support arithmetic, comparisons,
  `&&` / `||`, boolean literals and number functions such as `moveToward`.
- **Events and handlers.** `onPress`, `onRelease`, `onTap` and `onDrag` on
  Shapes, Texts and Widgets, and `onTick` on a record `DataSource`, write to
  data sources (`onTap: counter.value <- counter.value + 1`). Element state is
  readable in expressions as `id.pressed`, `id.hovered` and `id.pointer`.
  `connectInteraction(viewer, runtime)` from `stickyflow/viewer` wires pointer
  input to the runtime; `viewer.setPaused()` freezes shader time and ticks.
- **Shaders and widgets.** A `Shader` block with parameters that can be bound to
  data, new built-in shaders (`plasmaGauge`, `tickScale`, `button`,
  `chromaticGlassPlate`, orb and halo effects), `shaderProgram` and
  `SHADER_DEFAULTS` as exports, a native `RollingNumber` widget, a `tickScale`
  widget with numbers and a `ruler` widget with a bending wire and a knob.
- **Text block** with wider font weights and letter spacing, and editable
  `Shader` blocks.
- **Line charts:** `lineWidth`, `lineGlow`, `pointSize`, `pointFill`,
  `pointStrokeWidth`, per-series `dash` and `strokeWidth`, gradient strokes,
  and `highlightPoints` with a guide and a label.
- **Pie charts:** `pieStartAngle`, `pieSweep`, `pieExplode` (and a per-series
  `offset`), `pieGlow`, `pieStroke`, `pieStrokeWidth`, `pieLabelPosition`,
  `pieLabelContent`, `pieLabelColor` and `pieCenterText`.
- **Bar charts:** horizontal bars, segmented bars with gap and snap, tracks with
  hatching, photo backgrounds with frosted glass, per-bar gradients, glow, value
  labels, axis lines and ticks.
- Change-highlighting: `viewer.update()` takes an opt-in `highlightChanges` flag
  that briefly flashes the shapes an update added or changed, plus a `sceneDiff`
  event (always emitted) with added, removed and changed owner ids.
  `highlightChanges` also accepts `{ color }`.
- Bending orthogonal links with segment handles, editable frame titles, move and
  resize of widgets, an isometric snap grid for move and axis resize.
- Circular `radial` charts and configurable polar `areaOpacity`.
- Tier layering, viewer encapsulation and the headless guarantee are enforced by
  `test/boundary.test.ts`. A jsdom-based test project (`npm run test:dom`) covers
  the DOM-bound interaction tier.

### Changed

- **Breaking (terminology).** Runtime and interaction APIs use the canvas-object
  vocabulary: `entityClick` is `canvasObjectClick`, and the pure patch helpers
  are `insertCanvasObject` / `removeCanvasObject`. Diagnostic ownership is
  exposed as `ownerId` instead of `entityId`. The legacy SFL `Entity` block and
  the version-1 `data-sf-role="entity"` value remain supported.
- **Breaking (isometric objects).** One `fill` replaces `topFill`, `frontFill`
  and `sideFill`; the shaded sides are derived from it.
- **Breaking (internal module layout).** `rendering/renderScene` is split into
  `rendering/scene`, `rendering/renderInput` and `rendering/domContractVersion`.
  Only deep imports into `dist/rendering/renderScene` are affected.
- **Breaking (`Token`).** Lexer tokens carry required `endLine` and `endCol`.
- DOM-contract access moved into its own `domContract` tier, used by both the
  viewer and the interaction tier. `stickyflow/interaction` uses only the public
  `stickyflow/viewer` API.
- A pie label drag writes `labelOffsetX` and `labelOffsetY` instead of a
  `labelPulled` flag.
- The legend is off by default; `showLegend: true` turns it on.
- The package contains no comments in its sources, and the largest functions are
  split into small ones. Rendered output is byte-identical.

### Fixed

- `stickyflow/web-component` can be imported where there is no DOM (SSR). It no
  longer throws at import time, and `defineStickyflowDiagram()` does nothing
  without `customElements`.
- A property change on a chart no longer lands in a nested block that happens
  to share the key (for example the `text` of a `Rule`).
- A pie label can be pulled out of the ring again; its offset was clamped to zero.
- Pie and polar-area labels on black or gray slices stay readable.
- A glow on a small element is no longer cut to a box by the filter region.
- SFL patching no longer corrupts documents containing `"""` multiline strings.
  Block and property positions come from the real lexer, so there is a single
  SFL grammar.
- Property values that span multiple lines are replaced as a whole.
- A throwing host event handler no longer prevents the remaining handlers from
  running; the error is rethrown asynchronously.
- A press that the document handles no longer selects the element afterwards.
- Widget digits follow a changed value on update; shader surfaces render at the
  size shown on screen, so zoomed widgets stay sharp.

## [0.1.0] - 2026-07-26

First versioned release. Not yet published to npm.

### Added

- **`stickyflow`** — the static tier. `render()` / `renderCanvas()` turn SFL text
  into a self-contained SVG string with no DOM involved, so it runs in Node, in
  SSR, or in a build step. Also exposes the staged pipeline behind it
  (`parse`, `canonicalize`, `sflToCanvasState`, `sflToImportJson`,
  `sflToRenderInput`) for tools that need an intermediate representation.
- **`stickyflow/viewer`** — the read-only interactive tier. `createViewer()`
  mounts a diagram into a container element with select, hover, pan and zoom, and
  emits serializable events. Never mutates its own model.
- **`stickyflow/interaction`** — the editing tier, layered on top of the viewer.
  Two halves that can be used independently:
  - `bindEditing()` binds DOM gestures — double-click text edit, drag-to-move
    (including multi-selection), drag-to-resize, and drag-to-reconnect link
    endpoints — each reporting a serializable event rather than mutating anything.
  - Pure patch functions with no DOM dependency, usable from Node:
    `applyTextChange`, `applyMoveChange`, `applyResizeChange`,
    `applyLinkReconnectChange` turn a gesture's event into updated SFL text;
    `insertEntity`, `removeEntity`, `insertLink`, `removeLink` cover structural
    changes that no gesture produces.
- **`stickyflow/web-component`** — `defineStickyflowDiagram()` registers a drop-in
  `<stickyflow-diagram>` element.
- **`Table` as a first-class SFL block kind.** `Table t { … }` alongside the
  existing `Container t { kind: table … }`, which keeps working.
- **Interactive DOM contract** (`DOM_CONTRACT_VERSION`, currently `1`) — every
  rendered node carries its owner's role and id, so an interaction layer can map
  any sub-node back to the entity it belongs to.
- **Committed golden renders** (`test/__golden__/`) locking the pipeline's output,
  plus a repeat-render check asserting byte-identical results.

### Fixed

- **Link `segments:` were silently dropped.** A list-valued property never reached
  the renderer, because the generic string-props reader used for every other link
  property cannot stringify a list. Manually adjusted orthogonal routes now
  survive the round trip and render as authored.
- **Single-line blocks were mis-measured when patching SFL.** Block ranges were
  found by counting braces per line as a net delta, which cannot tell a block that
  opens and closes on one line apart from a line with no braces at all — so an
  edit could swallow the following sibling block. Brace matching is now a real
  character scan.
- **`Table` was missing from the patcher's block-header pattern**, making every
  `apply*Change` call a silent no-op for tables declared with the new keyword.
- **Locale-dependent node ordering.** Equal-order scene nodes were tie-broken with
  `localeCompare`, which is host- and ICU-dependent and could reorder output
  across machines. Now a locale-independent code-point compare.

[Unreleased]: https://github.com/D-Queck/stickyflow.js/compare/v0.1.0...HEAD
[0.7.0]: https://github.com/D-Queck/stickyflow.js/releases/tag/v0.7.0
[0.1.0]: https://github.com/D-Queck/stickyflow.js/releases/tag/v0.1.0
