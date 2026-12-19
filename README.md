# PennyProof

**A bill splitter whose shares are proved to add up, to the last cent.**

Split a $100.00 dinner between 3 people with naive rounding and everyone pays $33.33, so $99.99 is collected and a cent disappears. PennyProof charges one person $33.34 and the other two $33.33, which comes to exactly $100.00. It works the same in pounds, euros or any currency with a smallest coin.

That much is ordinary. The difference is that PennyProof's `split` is written in [Rattle](https://github.com/anthropics/rattle), Anthropic's research language for proved code. Its guarantees are part of the function's contract, and the compiler rejects the program unless the proofs check:

```rattle
#[total]
pub fn split(total: u64, people: u64) -> Vec<u64>
    requires { 0 < people }
    ensures count { length result ≡ people }
    ensures adds_up { specs.sum result ≡ total }
    ensures fair {
        (i v : ℕ) → get_elem? result i ≡ Some v → (v ≡ total / people) ⊎ (v ≡ total / people + 1)
    }
```

| Clause | What it promises |
|---|---|
| `#[total]` | `split` never panics, never overflows and always returns. |
| `count` | Exactly one share for each person. |
| `adds_up` | The shares add up to `total`, so no money is lost or made up. |
| `fair` | Every share is `total / people` or one unit more. |

Amounts are whole units of the smallest coin (cents, pence), so there is no floating point anywhere.

> **Status:** the proofs are written but have not yet passed the Rattle compiler. Building Rattle from source takes hours, and this README will say so plainly once `bazel build //split` succeeds.

![The demo: $100.00 split between 3 people, with one paying a cent more, beside naive rounding that loses a cent](demo/screenshot.png)

**Try it in the browser:** the `demo/` page runs the same steps in JavaScript and compares them with naive rounding.

## Layout

| Path | Contents |
|---|---|
| `split/src/lib.rt` | The `split` function and its contract |
| `split/specs/Lib.antt` | `sum`, the word the contract uses, in AnTT |
| `split/proofs/` | The loop invariant and the lemma that the proofs use |
| `cli/src/main.rs` | `pennyproof TOTAL PEOPLE`, a command-line tool that calls `split` |
| `demo/index.html` | The interactive web demo |

## Building

Rattle has no prebuilt releases. Clone it next to this folder and bootstrap its compiler (several hours; see its README):

```bash
git clone https://github.com/anthropics/rattle ../rattle
```

```bash
(cd ../rattle/rattle && ./bootstrap.sh)
```

Then, from this folder:

```bash
bazel build //split //cli:pennyproof
```

```bash
bazel-bin/cli/pennyproof 100000 3
```

## Caveats

Rattle is a research preview. Anthropic says it is not maintained, not security audited and has known holes, so treat this as a demonstration of proved code, not as a payments library.

## License

Apache 2.0, like Rattle.
