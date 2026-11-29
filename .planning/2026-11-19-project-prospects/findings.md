# Findings & Decisions

## Requirements
- Define a realistic product future for FitFlow.
- Use current implementation, audience fit, retention, monetization, and risk as planning inputs.
- Prefer a focused plan over adding more feature breadth.

## Research Findings
- Current product includes 1,324 exercises, seven executable plans, guided workout flow, local history, favorites, and a 1,000-item nutrition lookup.
- The training loop is now usable but still basic: set completion is action-level rather than set-level, records are local-only, and there is no adaptive weekly program.
- The product has no built-in funnel analytics, so acquisition, activation, and retention problems cannot yet be separated.
- The exercise media is attributed to GymVisual; commercial-use rights must be verified before growth or monetization.
- The original dataset contains mixed terminology and limited clinical context; safety and suitability metadata need curation.
- The nutrition module is broad and branded-food heavy, while adding little to the training decision.
- WeChat distribution favors lightweight tools, search/share entry points, and low-friction sessions without mandatory account creation.

## Technical Decisions
| Decision | Rationale |
|----------|-----------|
| Keep local-first onboarding and workouts | Minimizes activation friction while validating the core loop |
| Add instrumentation before cloud migration | Establishes baseline funnel and retention data cheaply |
| Introduce cloud sync after repeat usage is proven | Avoids building infrastructure for users who do not return |
| Model training as goal + time + equipment + experience | Matches what beginners know, unlike muscle-group-first browsing |

## Issues Encountered
| Issue | Resolution |
|-------|------------|
| Native divider and style inconsistencies found during product polish | Replaced with shared tokens and custom navigation |
| Media paths and compression caused runtime issues | Added absolute URL generation, regression tests, and removed Babel helper dependency |

## Resources
- Project README and current implementation.
- `design/DESIGN_SYSTEM.md`
- `tests/` regression suite
