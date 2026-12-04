# Plan: word surprise as a second reader of the news

A plan for job 1 of the [plan for a language model](local-llm-plan.md), the news of a sentence, by a different route. Written on 3 December 2026, against version 0.54.0. Everything in it was fixed before any surprise model was run on any case.

## The idea

A language model reading a passage gives each word a probability. Its surprise at a word, in bits, is minus the base-2 logarithm of that probability. Gopen and Swan's stress position is where a reader expects the news. Surprise is a direct, if rough, measure of how new a word is to a reader who has read the passage so far. Job 1 asks for the words that carry the news of a sentence. Here a small model gives them by surprise, and nothing writes text.

Three findings point to small models with little training:

- The bigger and more accurate a model, the worse its surprise fits human reading times (Oh & Schuler 2023, TACL 11).
- Pythia models fit reading times best after about two billion tokens of training, which is checkpoint `step1000`, and worse after more. Among small models trained afresh, the fit stopped improving at about 20 million parameters (Oh & Schuler 2023, Findings of EMNLP).
- GPT-2 small fit six reading corpora better than GPT-J and GPT-3 (Shain et al. 2024, PNAS 121).

Two findings shape the method:

- Word surprise summed from a model's pieces of words is wrong for tokenizers that mark the start of a word, as Pythia's does. The fix is to add a term for the word having ended (Pimentel & Meister 2024; Oh & Schuler 2024, both EMNLP).
- Surprise rises just after a discourse boundary and dips just before one (Tsipidi et al. 2025). The opening words of a sentence will tend to look surprising whatever they say. The method below compares each word with the same word read without the passage, which takes away most of that.

None of these studies tested whether surprise finds the news of a sentence in the sense this page means. This trial does.

## The models

Pythia, from EleutherAI, Apache-2.0. Each size has 154 checkpoints saved during training, loaded by name (`revision="step1000"`). One step is 2,097,152 tokens.

| Arm | Model | Checkpoint | Tokens seen | 8-bit file for the page |
|---|---|---|---|---|
| 14-early | pythia-14m | step1000 | 2.1 billion | about 15 MB, to be exported |
| 14-mid | pythia-14m | step8000 | 16.8 billion | about 15 MB, to be exported |
| 14-final | pythia-14m | step143000 | 300 billion | 14.6 MB, published (onnx-community) |
| 31-early | pythia-31m | step1000 | 2.1 billion | about 31 MB, to be exported |
| 31-mid | pythia-31m | step8000 | 16.8 billion | about 31 MB, to be exported |
| 31-final | pythia-31m | step143000 | 300 billion | 31.2 MB, published (Xenova) |
| 70-early | pythia-70m | step1000 | 2.1 billion | about 71 MB, to be exported |
| 70-mid | pythia-70m | step8000 | 16.8 billion | about 71 MB, to be exported |
| 70-final | pythia-70m | step143000 | 300 billion | 71.4 MB, published (Xenova) |

`step1000` is the checkpoint the research found best. `step8000` sits between it and the end, so a trend can be seen. The 70m files are over the page's limit of 60 MB. A 70m arm can be reported and run offline, in the command-line tool and the packages, but it cannot be loaded by the page.

## The method, fixed before any run

**Word surprise.** For each content word of the target sentence (the engine's content words, as on the page), with the passage before it:

1. The text is the two context sentences and the target, joined by spaces, after Pythia's start token. The word's pieces are the model's tokens that overlap it.
2. Surprise in context, `S`, is minus the sum of the log-probabilities of those pieces, plus the correction for a tokenizer that marks the start of a word: minus the log of the probability that the next token ends the word, plus the log of that probability at the word's start (Pimentel & Meister 2024). A token ends a word when it begins with a space or with punctuation, or is the end token. Counting punctuation as an end is this page's own choice, made so that the last word before a full stop is not counted as more surprising than it is.
3. Surprise without the passage, `S0`, is the same, with the target alone after the start token and a space before its first word, so that its words are cut into the same pieces.
4. In bits throughout.

**Two scores.**
- `S`: surprise in context. High means the reader did not expect the word.
- `D = S − S0`: how little the passage helped. Near zero or above means the passage did not prepare the word. Well below zero means the passage made it easy, which is what old information does.

**Two picks.**
- `one`: the content word with the highest score.
- `phrase`: that word, with the content words next to it, with no other word between, whose score is at least the median of the sentence's content words.

A pick lands on the planted news as in trial 9: it shares at least half of the news's content words, and at least half of its own content words are among them. Content words and stems are the engine's.

**Baselines,** with no model: the last third of the sentence, and the content words the passage has not used, as in trial 9.

## The cases

All are in `tools/trials/llm_cases.json`. Each passage has two sentences of context and a target in two orders, with the same planted news closing the sentence in one order and early in the other.

| Set | Passages | Use here | Why |
|---|---|---|---|
| news_tuning | 6 | Choosing | Written for tuning |
| news2_tuning | 6 | Choosing | Written for tuning |
| news | 12 | Choosing | Trial 9 found it at fault: the old words are always repeated and many openings are new. So it cannot be a fair test, and it is used for choosing only. |
| news2 | 12 | **Test** | Mended set. Never read by any surprise model. |
| news3 | 12 | **Test** | Written for this trial, after this plan was committed, by a writer that saw only `tools/trials/news3_brief.md`. Checked by `tools/trials/news3_check.js`. At most 3 of its 12 news phrases may be a number, because most of the earlier news is a number, and numbers are surprising almost anywhere. |

## Two stages

**Stage 1, choosing.** Every arm reads the 24 choosing passages (48 targets) once, and every score and pick is counted. One configuration (arm, score, pick) is chosen by these rules, in order:

1. The most picks that land, in both orders together.
2. Then the most in the weaker of the two orders.
3. Then the smaller model, then the earlier checkpoint, then score `S` before `D`, then pick `one` before `phrase`.

Nothing in the method may change after stage 1. The choice is written into the results file.

**Stage 2, the test.** The chosen configuration reads news2 and news3 once. It passes if on **each** set it meets the marks of job 1:

- News that comes early: the pick lands on it in at least 9 of 12.
- News that comes last: the pick lands on it in at least 10 of 12.

Every other configuration is counted on the test sets too and reported. None of them can pass, because choosing the best of 36 after seeing the test would be a test of nothing.

**Reported, with no mark:**
- the two baselines on each set;
- each set's two halves (old words repeated, old words said in other words);
- where in the sentence the most surprising content word falls, in each order;
- the seconds per passage on the trial computer.

## What a pass does and does not earn

Constructed cases can fail a method and cannot pass one. A pass on both sets earns the next step of the [plan](local-llm-plan.md): the natural set of 60 sentences, labelled by two people working apart. The plan asks for a model to beat both baselines there by 15 points, and that labelling still waits for a second labeller.

Only after that would the page offer anything: an optional, labelled picture of where surprise falls in each sentence, a news map, with a line on what it cannot tell. It never creates a note, never changes the revision receipt, and runs only if the writer asks for it. An early checkpoint would first be exported to ONNX and checked against PyTorch, as `tools/trials/export_nli.py` does for the entailment models.

A fail is written up as trial 24 in [trials/RESULTS.md](trials/RESULTS.md), as a pass would be.

**Outcome (3 December 2026).** The trial was run as planned and failed: the chosen configuration (`70m|step8000|D|phrase`) met one of the four marks. See [trial 24](trials/RESULTS.md). The natural-set step is not earned by this route.

## Running it

On the trial computer, with PyTorch and Transformers installed. The models are small: the nine checkpoints together are under 2 GB.

```sh
python3 tools/trials/surprise_trial.py --self-test                    # the word-surprise arithmetic, on a worked example
python3 tools/trials/surprise_trial.py --stage choose                 # stage 1: writes docs/trials/results-surprise-choose.json
python3 tools/trials/surprise_trial.py --stage test                   # stage 2: reads the choice from stage 1; writes docs/trials/results-surprise-test.json
```

The model files go to the Hugging Face cache, outside the repository.

## Sources

- Oh, B.-D. & Schuler, W. (2023). Why does surprisal from larger Transformer-based language models provide a poorer fit to human reading times? *Transactions of the ACL* 11, 336–350.
- Oh, B.-D. & Schuler, W. (2023). Transformer-based language model surprisal predicts human reading times best with about two billion training tokens. *Findings of EMNLP 2023*.
- Shain, C., Meister, C., Pimentel, T., Cotterell, R. & Levy, R. (2024). Large-scale evidence for logarithmic effects of word predictability on reading time. *PNAS* 121(10), e2307876121.
- Pimentel, T. & Meister, C. (2024). How to compute the probability of a word. *Proceedings of EMNLP 2024*, 18358–18375.
- Oh, B.-D. & Schuler, W. (2024). Leading whitespaces of language models' subword vocabulary pose a confound for calculating word probabilities. *Proceedings of EMNLP 2024*, 3464–3472.
- Tsipidi, E. et al. (2025). The harmonic structure of information contours. arXiv:2506.03902.
- Biderman, S. et al. (2023). Pythia: a suite for analyzing large language models across training and scaling. The models and their checkpoints: github.com/EleutherAI/pythia.
