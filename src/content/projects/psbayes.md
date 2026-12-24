---
title: PSBayes
tagline: A per-seed Bayesian estimator of how much risk is still left in a fuzzing campaign. First-author paper, accepted at ICSE 2027.
category: Research
context: Accepted at ICSE 2027
role: First of six authors. Implementation, experiments and writing.
dates: Oct 2025 - Jun 2026
status: Main research track, artifact public
order: 4
featured: true
cover: /projects/psbayes.png
stack: [Python, LLVM, libFuzzer, Google FuzzBench, Docker, AWS EC2]
links:
  - label: View the artifact
    href: https://github.com/Srivatsa03/psbayes-artifact
  - label: FuzzBench fork
    href: https://github.com/Srivatsa03/fuzzbench
flow:
  - name: Instrumented fuzzer
    detail: Patches to LLVM's libFuzzer so every run logs, per seed, how many attempts succeeded and how many failed.
  - name: Campaigns
    detail: Eight Google FuzzBench benchmarks on AWS, one container each, covering 18,861 discovery rounds.
  - name: Per-seed posterior
    detail: Each seed's mutation history is its own run of Bernoulli trials with a Beta posterior, so evidence builds up per seed and a barely-fuzzed seed can't dominate the estimate.
  - name: Two estimators
    detail: PSBayes99 uses a Bayes-factor threshold and is tuned for accuracy. PSBayesPM uses the posterior mean and is tuned for safety, so it almost never underestimates.
  - name: Shared ground truth
    detail: Every estimator, the baselines and ours, is scored against the same trials-to-discovery ground truth.
  - name: Artifact
    detail: The raw campaign logs, the libFuzzer patch, the pinned FuzzBench fork and LLVM commit it ran on, and one notebook that runs every estimator and regenerates every table and figure in the paper.
highlights:
  - value: "ICSE 2027"
    label: "First-author paper, accepted without revisions (119 of 2,375)"
  - value: "~24 points"
    label: "Lower error than earlier estimators"
  - value: "0.04%"
    label: "How often the cautious version said stop too early"
results:
  - value: ~24 points
    label: Lower weighted accuracy error for PSBayes99 than prior residual-risk estimators
    source: Accepted paper, across 8 FuzzBench benchmarks
  - value: 0.04%
    label: How often PSBayesPM underestimated the remaining effort, for teams that can't afford to stop early
    source: Accepted paper
  - value: "8"
    label: Real-world FuzzBench benchmarks, from freetype2 and libxml to re2 and zlib
    source: Artifact, data/raw
  - value: 18,861
    label: Discovery rounds across the campaigns
    source: Paper evaluation
---

## The question

Fuzzing tests software by throwing millions of random inputs at it. It can run forever, so teams have to decide when to stop. PSBayes estimates how much risk is still left at any point, so a team can stop on a number instead of a guess.

<!-- highlights -->

## My part

I came up with the per-seed model, built it, ran the experiments on AWS across 8 real-world programs, and wrote the paper as first of six authors. Everything is public, and one notebook rebuilds every table in the paper in about 10 minutes on a laptop.

<!-- details -->

## The problem

Fuzzing can't prove there are no bugs left, so the real question is when to stop, and how much risk you still carry when you do. The standard estimators give each seed a single point estimate and don't say how much evidence sits behind it. A seed that has barely been fuzzed can then dominate the prediction.

PSBayes models each seed's success rate as its own Beta posterior. I came up with the per-seed model, built it, ran the experiments and wrote the paper as first of six authors. It was accepted at ICSE 2027 without revisions, one of 119 papers out of 2,375 submissions to the main research track.

## How it works

<!-- flow -->

## Decisions and tradeoffs

- **Per-seed instead of pooled statistics.** Hard seeds keep their evidence even after they age out of the recent window.
- **One shared ground truth for every estimator.** Scoring the baselines on one ground truth and ours on another would compare apples to oranges.
- **No oracle scaling factor.** The estimator only uses what a fuzzer can see during a campaign, and that's the point of it.
- **Two estimators for two costs.** Some teams care about accuracy, others can't afford to stop early, so there's one of each.

## What broke

- **The scale mismatch.** Single-thread predictions were being scored against a ten-fork maximum, which made every estimator look like it underestimated 68% of the time. On one benchmark the median ratio between the two was 76x. Switching everything to a single trials-to-discovery ground truth fixed it.
- **A headline compared across two ground truths.** A collaborator caught it, and we re-scored every estimator on the same ground truth with no new runs.
- **A quantile bug.** The model used the lower bound where it needed the upper one, and underestimation stayed inflated until it was fixed.

## Results

<!-- results -->

The artifact has the raw campaign logs and the notebook, so the paper's tables and figures can be rebuilt in 5 to 10 minutes on a laptop.

## Limits

The evaluation covers one benchmark suite, eight FuzzBench programs, and the evaluated estimator assumes the fuzzer picks seeds uniformly.
