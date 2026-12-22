# user-stories reference

Story format, quality checks, splitting patterns, and acceptance criteria style.

## Story format

```markdown
### US-3: Export a report as PDF

As a team lead, I want to export a report as a PDF, so that I can share it with people who have no account.

**Acceptance criteria**

Scenario: Export a finished report
  Given I am viewing a finished report
  When I choose "Export as PDF"
  Then a PDF of the report downloads
  And it contains every chart shown on the screen

Scenario: Report still loading
  Given a report is still loading
  When I open the export menu
  Then "Export as PDF" is disabled

**Depends on:** US-1
**Source:** PRD section 4.2, requirement R3
```

## INVEST checks

| Letter | The story is... | Fix when it fails |
|---|---|---|
| I | Independent: it can be built and released without waiting for another story, or the dependency is stated | Merge tightly coupled stories, or reorder and state the dependency |
| N | Negotiable: it states the need, not a fixed design | Move UI and implementation detail into notes |
| V | Valuable: a user or customer gets something from it | Combine technical tasks into the story they serve |
| E | Estimable: the team knows enough to size it | Add an open question, or a time-boxed research story |
| S | Small: it fits in one sprint | Split it with a pattern below |
| T | Testable: the criteria say how to check it is done | Rewrite criteria as observable outcomes |

## Splitting patterns

| Pattern | Example |
|---|---|
| By workflow step | "Sign up" → enter details, confirm email, complete profile |
| By business rule | "Apply discounts" → percentage discount, fixed discount, expired code |
| Simple case first | Export one report → export several at once |
| By data type or variation | Import CSV → import Excel |
| By operation | Manage tags → create, rename, delete |
| Happy path, then errors | Pay by card → declined card, network failure |
| Defer quality | Works correctly first; performance or polish as a later story |
| By platform or role | Admin view, then member view |

Every split story must still be usable on its own.

## Acceptance criteria style

- Write scenarios in Given (context), When (action), Then (outcome), with And for extra steps.
- One behavior per scenario. The Then line states something a tester can observe.
- Use real example values ("a report with 3 charts") instead of abstractions where it helps.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| Bill Wake, "INVEST in Good Stories, and SMART Tasks" (2003) | https://xp123.com/articles/invest-in-good-stories-and-smart-tasks/ | Article (cited, ideas only) | The six INVEST criteria |
| Cucumber documentation: Gherkin reference | https://cucumber.io/docs/gherkin/reference/ | MIT | Given/When/Then keywords |
| Mike Cohn, User Stories Applied (2004) | https://www.mountaingoatsoftware.com/books/user-stories-applied | Book (cited, ideas only) | The role, goal, benefit story form |
