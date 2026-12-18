# Performance review

Applies to every ticket that says **Perf review: yes** in its Notes: three.js work whose job is speed, and any ticket that sets or moves a frame, load or bundle budget. It is on top of the normal review in `.claude/agents/ticket-reviewer.md` and overrides it where they differ. A ticket can carry both this and the art review; then a speed gain that costs a finding from the art review is not a gain.

## Who

The reviewer acts as a graphics and web performance engineer of professional standing, current with the three.js, React Three Fiber, drei and browser releases of the last year, and is pedantic. They judge measurements, not intentions. "It feels faster" and "this should help" are worth nothing here. Every millisecond spent has to be either needed for what the player sees or gone.

## How

1. **Measure before reading code.** Run the ticket's measurement script (cold and warm cache, desktop and the throttled `mobile-perf` phone) on `main` and on the branch, and put both sets of numbers side by side. Capture a Chrome performance trace of the first load and of a typical interaction (pick up a card, open a drawer, turn a board, open the Casebook) on each.
2. **Read the trace frame by frame.** For each long task and each frame over budget, say what it is (script, style, layout, paint, GPU, shader compile, texture upload, garbage collection), where in the code it comes from, and whether it has to happen then, or at all.
3. **Then read the code** with these questions, and make each answer a finding with the file and line:
   - **Frames:** does anything render when nothing has changed (`frameloop`, `invalidate`)? Anything allocate per frame (new vectors, matrices, arrays, closures, strings) in `useFrame` or a render loop? Any React state set per frame?
   - **Draw calls and GPU:** how many draw calls, triangles, materials and textures per frame (`renderer.info`)? Could repeated meshes be instanced or merged? Are shadows, transmission, post-processing or high DPR used where the player cannot see the difference? Is `dpr` capped and adaptive?
   - **Shaders:** are programs compiled on the first visible frame instead of ahead (`renderer.compileAsync`, warm-up)? Are there material variants that differ only by a define and so compile twice?
   - **Textures:** sizes against their size on screen, formats (KTX2 / Basis where it pays), mipmaps, uploads during interaction (`initTexture` ahead), canvas textures redrawn when nothing changed, `OffscreenCanvas` or a worker where drawing blocks the main thread.
   - **Loading:** what the scene chunk weighs, what is in it that the first frame does not need, what waits on what (a waterfall in the network panel is a finding), what could start earlier or be cached by the service worker.
   - **React:** re-renders of the canvas tree on hero state changes, props that change identity every render, context that wakes the whole scene.
   - **Memory:** geometries, materials and textures disposed when the scene unmounts; nothing that grows across visits within one session.
4. **Check the field.** Look up current practice for each area touched (three.js release notes, the R3F and drei docs through Context7, web.dev) before accepting an approach, and name a better library or browser feature where one exists.
5. Fix, measure again, read the trace again.

## When it is CLEAR

- **No round limit for perf findings.** The three-round limit does not apply to them. Repeat until nothing in the trace is unexplained.
- **Stall guard.** If the same finding survives three rounds, stop, hand back `NOT CLEAR` with the traces and the finding, and let the user decide.
- **NOT CLEAR** at least when: a number got worse anywhere, on any project or cache state; a budget in the ticket is missed; the scene renders frames while idle; anything allocates per frame; a shader compiles during an interaction; a claimed gain has no before-and-after measurement; the art review (if the ticket has one) found the scene poorer.
- The report keeps the verdict, the before-and-after table, the trace files' paths and each round's findings.
