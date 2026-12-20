# adr-writer reference

Templates, status values, and numbering rules for architecture decision records.

## MADR format (default for new ADR folders)

Each heading below is described in our own words. Optional sections can be left out when there is nothing to say.

```markdown
---
status: accepted
date: YYYY-MM-DD
decision-makers: <names or roles>
---

# <Short title in the form of a decision, e.g. "Use PostgreSQL for event storage">

## Context and Problem Statement

<The situation and the question that needed an answer, in two to four sentences.>

## Decision Drivers

* <A quality, constraint, or force that shaped the choice>

## Considered Options

* <Option 1>
* <Option 2>

## Decision Outcome

Chosen option: "<Option>", because <the main reason>.

### Consequences

* Good, because <a benefit>
* Bad, because <a cost or risk accepted>

### Confirmation

<How the team will check the decision is followed, e.g. a review rule or a test.>

## Pros and Cons of the Options

### <Option 1>

* Good, because <...>
* Bad, because <...>

## More Information

<Links, related ADRs, when to revisit the decision.>
```

Optional sections: Decision Drivers, Confirmation, Pros and Cons of the Options, and More Information. The front matter is also optional; if the project does not use front matter, put the status and date as plain lines under the title.

## Nygard format (short)

The original lightweight format, used by many existing ADR folders:

```markdown
# <Number>. <Title>

Date: YYYY-MM-DD

## Status

<Proposed | Accepted | Deprecated | Superseded by [ADR-NNNN](NNNN-title.md)>

## Context

<The forces at play: technical, organizational, and project constraints.>

## Decision

<The decision, stated in full sentences, in active voice: "We will ...">

## Consequences

<What becomes easier or harder, both good and bad.>
```

## Status values

| Status | Meaning |
|---|---|
| Proposed | Written for discussion; not yet agreed |
| Accepted | Agreed and in effect |
| Rejected | Considered and decided against (kept for the record) |
| Deprecated | No longer applies, with nothing replacing it |
| Superseded | Replaced by a newer ADR; link to it |

## Numbering and filenames

- Numbers are sequential and never reused, even for rejected records.
- Pad to the width the folder uses; use four digits for a new folder (`0001`).
- Filenames are the number, a hyphen, and the title in lowercase kebab case: `0001-record-architecture-decisions.md`.
- A new folder often starts with `0001-record-architecture-decisions.md`, stating that the team keeps ADRs. Offer it, but do not create it unasked.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| MADR 4.0.0 (Markdown Architectural Decision Records) | https://adr.github.io/madr/ | MIT OR CC0-1.0 | Section names and optional sections; descriptions are our own |
| Michael Nygard, "Documenting Architecture Decisions" (2011) | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions | CC0 (as stated by the ADR community templates) | The short format's section names and the numbering idea |
| ADR GitHub organization | https://adr.github.io/ | Various open licenses | Status values and naming conventions |
