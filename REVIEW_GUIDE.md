# A practical review guide

Start with the behavior a caller depends on. A useful finding should make its
consequence and evidence easy for someone else to reproduce.

## Finding format

- **Requirement:** What behavior is promised, and where is that contract defined?
- **Counterexample:** What is the smallest input or execution order that breaks it?
- **Impact:** Does the defect lose data, miscompute a result, consume unbounded
  resources, or merely make the implementation harder to understand?
- **Correction:** What is the smallest change that satisfies the requirement?
- **Regression evidence:** Which test fails before the correction and passes after it?
- **Remaining boundary:** What does the correction deliberately leave to the caller?

## Review lenses

| Lens | Questions worth asking |
| --- | --- |
| Contracts | Are absence, empty values, and invalid values distinguished? |
| Representation | Can conversions or arithmetic lose information? |
| Resources | Are request count, concurrency, memory, or time actually bounded? |
| Failure | What continues after an error, and what is returned to the caller? |
| Cancellation | Does cancellation stop scheduling, active work, or both? |
| Evidence | Can a deterministic test demonstrate the consequence? |

Describe a correctness defect separately from a stylistic preference. Avoid
severity claims without an example of impact. If a requirement is ambiguous,
state the assumption before proposing a correction.
