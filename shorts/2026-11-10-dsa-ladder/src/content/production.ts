// Where each technique runs in real software. One note per problem id.
//
// Rules for a note: name a real kind of system, say why the cost matters at scale, and link a primary
// source for every claim about a named product. Where no product runs the technique literally, say so
// and name the reasoning that carries over. `how` holds paragraphs separated by a blank line.
import type { ProductionNote } from './types.ts'

export const notes: Record<string, ProductionNote> = {
  // Arrays: two pointers
  lc167: {
    where: 'Matching two sorted lists without a nested loop',
    how: 'When two inputs are already sorted, a database does not compare every row with every row. It keeps a cursor in each input and moves whichever one is behind, so each step rules out candidates that can no longer match. PostgreSQL calls this a merge join.\n\nSearch engines use the same move on posting lists: to answer a query with two words, Lucene walks two sorted lists of document ids and keeps the ids found in both. On lists with millions of ids, one pass instead of n^2 comparisons is the difference between milliseconds and minutes.',
    sources: [
      { label: 'PostgreSQL: how the planner uses merge join', url: 'https://www.postgresql.org/docs/current/planner-optimizer.html' },
      { label: 'Lucene: ConjunctionDISI source', url: 'https://github.com/apache/lucene/blob/main/lucene/core/src/java/org/apache/lucene/search/ConjunctionDISI.java' },
    ],
  },
  lc11: {
    where: 'A proof habit more than a product feature',
    how: 'No product stores water between two bars. What this problem trains is the argument for throwing options away: the shorter side can never do better with a narrower gap, so every pair that uses it is already beaten. Any search that prunes with "this candidate cannot beat the best so far", such as branch and bound, relies on the same reasoning.\n\nThe payoff is the one this whole group shares: a rule that discards a full row of candidates per step turns n^2 pair checks into n.',
    sources: [],
  },
  lc75: {
    where: 'The partition step inside real sort functions',
    how: 'Sorting three values in one pass is known as the Dutch national flag problem, set by Edsger Dijkstra. The same three-region partition sits inside production quicksorts, where the regions are smaller than the pivot, equal to it and larger. Grouping the equal values means they are never sorted again, which matters on real data full of repeats such as status codes or country names.\n\nJava sorts arrays of primitives with a dual-pivot quicksort built on this kind of in-place partitioning.',
    sources: [
      { label: 'Dutch national flag problem', url: 'https://en.wikipedia.org/wiki/Dutch_national_flag_problem' },
      { label: 'OpenJDK: DualPivotQuicksort source', url: 'https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/DualPivotQuicksort.java' },
    ],
  },
  lc15: {
    where: 'Matching entries that cancel out, and a yardstick in theory',
    how: 'Reconciliation work looks for small groups of ledger entries that net to zero, for example one payment that settles two invoices. With a sorted list, fixing one entry and sweeping two pointers over the rest finds every such triple in n^2 steps instead of n^3. At 10,000 entries that is 100 million steps against a trillion.\n\n3SUM is also a reference point in computer science. Nobody has found a method much faster than n^2, and many geometry problems are classed as 3SUM-hard, meaning they are at least as difficult.',
    sources: [{ label: '3SUM and 3SUM-hardness', url: 'https://en.wikipedia.org/wiki/3SUM' }],
  },
  'gfg-triplet-sum': {
    where: 'Yes-or-no checks that can stop at the first hit',
    how: 'Many production checks only need to know whether something exists, not list every case: is there any combination of three line items that explains this difference, any three readings that add up to the alarm level. A decision version can return the moment it finds one match, so on typical data it finishes far earlier than a version that must collect every answer.\n\nThe worst case is still n^2, which is why the sorted two-pointer sweep matters. A triple loop over 5,000 values is about 20 billion checks.',
    sources: [],
  },
  lc18: {
    where: 'k-sum searches, from money matching to proof-of-work',
    how: '4Sum is 3Sum with one more fixed loop, and the pattern continues: any k-sum reduces to two pointers on the last two values. The production detail is overflow. Four values near two billion do not fit in a 32-bit `int`, and a sum that wraps around silently matches the wrong target, so real code widens to `long` before adding.\n\nA close relative runs in cryptography. The Equihash proof-of-work used by Zcash asks miners to find a set of values whose XOR is zero, a version of the generalized birthday problem.',
    sources: [{ label: 'Equihash', url: 'https://en.wikipedia.org/wiki/Equihash' }],
  },
  lc287: {
    where: 'Cycle detection with two pointers and no extra memory',
    how: "Floyd's tortoise and hare, the method behind the best solution here, detects a loop in any sequence where each item leads to exactly one next item. It needs two pointers and nothing else, which is why it is used where memory is tight or the sequence is too long to store.\n\nPollard's rho algorithm for factoring large numbers uses it to notice when a generated sequence starts repeating. The same check finds a corrupted linked list that loops back on itself, without marking any node.",
    sources: [
      { label: 'Cycle detection', url: 'https://en.wikipedia.org/wiki/Cycle_detection' },
      { label: "Pollard's rho algorithm", url: 'https://en.wikipedia.org/wiki/Pollard%27s_rho_algorithm' },
    ],
  },
  lc42: {
    where: 'Terrain analysis: how much water a landscape holds',
    how: 'Geographic software answers this question on real elevation maps. Before it can trace rivers it has to fill every pit in the terrain up to its spill level, and the filled volume is the trapped water. The Priority-Flood algorithm does this for very large grids, and it rests on the idea you use here: the water level at a point is set by the lowest wall on the best escape route, so the work proceeds inward from the boundary.\n\nIn one dimension that becomes two pointers moving in from both ends, with constant memory.',
    sources: [{ label: 'Priority-Flood: depression filling for elevation models', url: 'https://arxiv.org/abs/1511.04463' }],
  },

  // Arrays: prefix sums
  lc238: {
    where: 'Leave-one-out totals, and prefix scans on GPUs',
    how: "Analytics often needs, for each item, the combined value of all the others: each store's share against the rest, each feature's effect with itself removed. Dividing the total by the item fails as soon as a value is zero, and for many operations there is no division at all. Combining a running result from the left with one from the right gives every leave-one-out answer in two passes.\n\nThe running result is called a prefix scan. It is a basic building block of parallel computing, and GPU libraries ship it as a primitive because sorting and compaction are built from it.",
    sources: [
      { label: 'GPU Gems 3: Parallel Prefix Sum (Scan) with CUDA', url: 'https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda' },
      { label: 'Prefix sum', url: 'https://en.wikipedia.org/wiki/Prefix_sum' },
    ],
  },
  'gfg-subarray-sum': {
    where: 'Finding the stretch of activity that adds up to a known amount',
    how: 'Support and finance teams ask this of ordered records: which run of consecutive transactions adds up to the disputed amount, which consecutive days of usage reach the billed quota. Because the values are never negative, a window whose total is too large can only be fixed by dropping items from its left, so one pass is enough.\n\nKeeping a total over a moving window is also how rate limiters count recent requests. Cloudflare has described the sliding window it uses to do that across millions of domains.',
    sources: [{ label: 'Cloudflare: how we built rate limiting', url: 'https://blog.cloudflare.com/counting-things-a-lot-of-different-things/' }],
  },
  'gfg-zero-sum': {
    where: 'Spotting a stretch that nets to nothing',
    how: 'If a running total shows the same value at two moments, everything in between cancelled out. Auditors use this to find runs of ledger entries that net to zero, such as a charge and its hidden reversal, and monitoring uses it to find periods where a level ended up where it began.\n\nStoring each running total in a hash set makes the check one lookup per item. Without it you would compare every pair of positions, which is n^2 and unusable on a day of transactions.',
    sources: [{ label: 'Prefix sum', url: 'https://en.wikipedia.org/wiki/Prefix_sum' }],
  },
  lc560: {
    where: 'Counters in monitoring systems are prefix sums',
    how: 'A Prometheus counter only ever goes up: it is the running total of every request, error or byte since the process started. To get the number of requests between two moments, the query engine subtracts the earlier reading from the later one. That is the central move of this problem: a range sum is the difference of two prefix sums.\n\nAsking how many time ranges saw exactly k events turns into asking, at each reading S, how many earlier readings were S - k. A hash map of the readings seen so far answers that in one step.',
    sources: [
      { label: 'Prometheus: the counter metric type', url: 'https://prometheus.io/docs/concepts/metric_types/' },
      { label: 'Prometheus: increase() and rate()', url: 'https://prometheus.io/docs/prometheus/latest/querying/functions/' },
    ],
  },
  lc974: {
    where: 'Bucketing by remainder',
    how: 'Two running totals with the same remainder differ by a multiple of k, so the items between them add up to a multiple of k. Grouping by remainder is the same trick as placing keys into k buckets by hash, and it needs only an array of k counters, which is small and cache-friendly.\n\nTeams meet this when a quantity must come in whole units: which runs of orders fill complete pallets of k boxes, which stretches of a byte stream end on a block boundary. In Java the remainder of a negative number is negative, a classic source of production bugs, so it has to be shifted into range.',
    sources: [],
  },
  lc525: {
    where: 'The longest balanced stretch between two kinds of events',
    how: 'Replace one kind of event with +1 and the other with -1, and a balanced stretch becomes a stretch that sums to zero. That turns questions such as the longest period where wins equal losses, or where an A/B test served both variants equally often, into a prefix-sum lookup.\n\nThe map only needs the first position where each running total appeared, so memory stays at one entry per distinct total and the scan is a single pass.',
    sources: [],
  },
  'hr-array-manipulation': {
    where: 'Applying many range updates at once',
    how: 'Marking only where a range starts and where it ends, then taking one running total, is called a difference array. The same idea serves any workload made of overlapping spans: bookings that each occupy a run of dates, promotions that each apply over a range of prices, sequencing reads that each cover a stretch of a genome.\n\nUpdating every cell of every range costs the number of ranges times their length. The difference array costs one step per range plus one pass, which is why the simple loop times out here and the marked version does not.',
    sources: [{ label: 'Prefix sum', url: 'https://en.wikipedia.org/wiki/Prefix_sum' }],
  },

  // Arrays: Kadane and best-so-far
  lc53: {
    where: 'Where the problem came from: finding patterns in images',
    how: 'This problem was posed in 1977 by Ulf Grenander, who wanted the rectangle with the largest total in a grid of numbers as a way to detect patterns in digitised images. The one-dimensional version was a stepping stone, and Jay Kadane solved it in linear time soon after.\n\nToday the same scan finds the best stretch in any series of gains and losses: the most profitable holding period in a price history, or the segment of a DNA sequence that scores highest for some property. On a year of per-second prices, n^2 is about a quadrillion steps and the linear scan is about 31 million.',
    sources: [{ label: 'Maximum subarray problem: history and applications', url: 'https://en.wikipedia.org/wiki/Maximum_subarray_problem' }],
  },
  lc122: {
    where: 'Total climb: adding up every upward step',
    how: 'The best profit with unlimited trades is the sum of every rise between neighbouring days. Fitness apps and mapping tools compute the same quantity under another name: cumulative elevation gain is the sum of every upward step along a route, with the descents ignored.\n\nIt is one subtraction per pair of neighbours, so it runs comfortably on a live stream. The production care goes into noise. Real elevation and price data jitter, so systems smooth the series or ignore steps below a threshold before adding.',
    sources: [{ label: 'Cumulative elevation gain', url: 'https://en.wikipedia.org/wiki/Cumulative_elevation_gain' }],
  },
  lc152: {
    where: 'Tracking both extremes because a sign can swap them',
    how: 'Multiplying by a negative number turns the smallest value into the largest. Code that tracks only a maximum gets this wrong, so the solution carries the minimum as well. Interval arithmetic uses the same rule: to multiply two ranges it takes the smallest and the largest of the four end-point products.\n\nThat matters in practice because compilers and static analysers track the possible range of an integer to prove that an index is in bounds or that a sum cannot overflow. They carry a low and a high bound through each multiplication, as you do here.',
    sources: [
      { label: 'Interval arithmetic', url: 'https://en.wikipedia.org/wiki/Interval_arithmetic' },
      { label: 'Boost Interval library', url: 'https://www.boost.org/doc/libs/release/libs/numeric/interval/doc/interval.htm' },
    ],
  },
  lc918: {
    where: 'The best window on a ring',
    how: 'Some data has no real start or end: hours of the day in a shift roster, positions on a circular genome, slots in a ring buffer. The best window may wrap past the end and continue from the start.\n\nInstead of trying every rotation, which costs n^2, notice that a wrapping window is everything except a non-wrapping window in the middle. So the answer is the larger of the usual best window and the total minus the worst window, and one pass finds both.',
    sources: [{ label: 'Circular buffer', url: 'https://en.wikipedia.org/wiki/Circular_buffer' }],
  },

  // Arrays: greedy passes
  lc55: {
    where: 'Does a chain of ranges reach the end without a gap?',
    how: 'Each position here covers a range ahead of it, and the question is whether the covered ranges link up from start to finish. Media players ask this about buffered data: can playback continue from the current position to a target using what is already downloaded. HTTP lets a client fetch a file as separate byte ranges, so a download manager makes the same check before it declares a file complete.\n\nTracking only the farthest point reached so far answers it in one pass, with no table of reachable positions.',
    sources: [{ label: 'RFC 9110: HTTP range requests', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#name-range-requests' }],
  },
  lc45: {
    where: 'The fewest hops to cover a distance',
    how: 'Minimum jumps is a shortest-path question on a line, and the greedy scan is a breadth-first search in disguise: everything reachable with one jump forms the first layer, everything reachable from that layer forms the second, and so on. Because each layer is a contiguous range, two indexes replace the queue.\n\nPlanners use this shape to choose the fewest relay stations, charging stops or cached segments needed to span a route, where each option covers a stretch ahead of it.',
    sources: [],
  },
  lc134: {
    where: 'A running balance that must never go negative',
    how: 'Any process that earns and spends around a loop has this shape: a delivery vehicle that recharges at stops, an account with a fixed cycle of deposits and bills. If the total earned covers the total spent, there is always a starting point from which the balance never dips below zero, and it is the point just after the balance reaches its lowest.\n\nOne pass that moves the start whenever the tank goes negative finds it. Trying every start separately is n^2.',
    sources: [],
  },
  lc135: {
    where: 'Rules that look at both neighbours',
    how: 'Few products hand out candy, but many assign levels under a rule about neighbours: each item must sit above any neighbour it outranks, and the total should be as small as possible. Handling the left-hand rule in one sweep, the right-hand rule in another, and keeping the larger requirement at each position satisfies both sides without conflict.\n\nThe gain at scale is that two linear passes replace repeated fixing-up. Nudging neighbours until nothing changes can take n^2 steps on one long rising run.',
    sources: [],
  },

  // Arrays: sliding window
  lc209: {
    where: 'Stream processing: totals over a moving window',
    how: 'Alerting and analytics constantly ask how much happened in the most recent stretch: bytes in the last minute, orders in the last hour. Stream processors such as Apache Flink keep a sliding window and update its result as events enter and leave, instead of adding up the whole window again each time.\n\nThis problem turns that around: find the shortest window whose total reaches a threshold, which is how you would find the fastest burst that tripped a limit. Each item enters the window once and leaves once, so the scan is linear however long the stream is.',
    sources: [{ label: 'Apache Flink: windows', url: 'https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/' }],
  },
  lc1004: {
    where: 'Streaks that forgive a few misses',
    how: 'Habit trackers and learning apps count streaks, and many let a streak survive a small number of missed days. Reliability reports ask the same thing about uptime: the longest healthy run if up to k bad minutes are tolerated.\n\nBoth are the longest window that contains at most k zeros. One window that grows on the right, and shrinks on the left only when the budget is exceeded, answers it in a single pass, so it works on years of per-minute data.',
    sources: [],
  },
  lc904: {
    where: 'How many distinct things were touched recently',
    how: "Operating systems reason about a program's working set: the distinct memory pages it used in a recent window. Caches and analytics ask similar questions, such as the longest period during which a user stayed within two product categories.\n\nKeeping a count per value inside the window, and dropping a value when its count returns to zero, tracks the number of distinct items as the window slides. The work per step is constant, so the cost does not depend on how long the window gets.",
    sources: [{ label: 'Working set', url: 'https://en.wikipedia.org/wiki/Working_set' }],
  },
  lc239: {
    where: 'Moving maximum in data libraries and in the Linux network stack',
    how: 'A rolling maximum is a standard time-series operation. pandas computes rolling max and min with a double-ended queue that keeps only the values that can still become the maximum, the structure this problem teaches, so each value is added once and removed once.\n\nThe Linux kernel needs the same statistic for TCP: it tracks the minimum round-trip time and the maximum delivery rate seen over a recent window. Recomputing the maximum of every window from scratch costs n times k. The queue makes it n.',
    sources: [
      { label: 'pandas: rolling window aggregations source', url: 'https://github.com/pandas-dev/pandas/blob/main/pandas/_libs/window/aggregations.pyx' },
      { label: 'Linux: windowed min/max tracker', url: 'https://github.com/torvalds/linux/blob/master/lib/win_minmax.c' },
    ],
  },
  lc992: {
    where: 'Counting exactly k by subtracting two easier counts',
    how: 'Windows with at most k distinct values are easy to count, because shrinking a valid window keeps it valid. Windows with exactly k are not. The fix is to count at most k and subtract at most k - 1.\n\nThis subtraction shows up whenever a report needs an exact band: sessions that touched exactly three product categories, time ranges with exactly two kinds of error. Each of the two counts is one linear pass, where checking every window directly would be n^2.',
    sources: [],
  },

  // Arrays: in-place rearranging
  lc189: {
    where: 'Moving a block of text or data in place',
    how: "Rotating by three reversals is the classic way to move a block without a second buffer. Jon Bentley's Programming Pearls describes the same code moving lines inside an early text editor. The C++ standard library offers the operation as `std::rotate`, and moving a selection to a new place in a list is a rotation of the items in between.\n\nShifting by one position k times costs n times k. The reversal method touches each element a constant number of times, whatever k is.",
    sources: [{ label: 'C++ reference: std::rotate', url: 'https://en.cppreference.com/w/cpp/algorithm/rotate' }],
  },
  lc2149: {
    where: "Interleaving two streams while keeping each one's order",
    how: 'Alternating items from two sources, without reordering either source, is how interleaved experiments work in search and recommendations: results from two ranking algorithms are woven into one list, and what users pick shows which algorithm they prefer. Netflix describes using interleaving to compare ranking algorithms faster than a standard A/B test.\n\nTwo write positions, one for each source, fill the output in a single pass.',
    sources: [{ label: 'Netflix: interleaving in online experiments', url: 'https://netflixtechblog.com/interleaving-in-online-experiments-at-netflix-a04ee392ec55' }],
  },
  lc31: {
    where: 'A standard library function, and a way to walk every ordering',
    how: 'This algorithm is `std::next_permutation` in the C++ standard library. Calling it in a loop visits every arrangement of a list in dictionary order with no memory beyond the list itself, which is how test code tries every order of a set of operations to hunt for ordering bugs.\n\nIt finds the next arrangement in linear time by changing as little of the tail as possible. Building all arrangements first would need n factorial entries, which is out of reach beyond about 12 items.',
    sources: [{ label: 'C++ reference: std::next_permutation', url: 'https://en.cppreference.com/w/cpp/algorithm/next_permutation' }],
  },
  'hr-minimum-swaps-2': {
    where: 'Applying a reordering with the fewest moves',
    how: 'Every reordering breaks down into cycles: this item belongs where that one is, which belongs where a third is, until the chain returns to the start. A cycle of length c needs c - 1 swaps, so the minimum is the number of items minus the number of cycles.\n\nSoftware that must reorder large records in place follows these cycles instead of copying everything, and in-place matrix transposition is built the same way. The minimum also tells you how far a list is from sorted.',
    sources: [{ label: 'In-place matrix transposition', url: 'https://en.wikipedia.org/wiki/In-place_matrix_transposition' }],
  },
  'hr-new-year-chaos': {
    where: 'Measuring how far a sequence is out of order',
    how: 'Networks deliver packets out of order, and operators need to say by how much. RFC 4737 defines reordering metrics that record how far a packet arrived from its expected position, which is the quantity this puzzle counts as bribes.\n\nThe efficient solution uses the bound in the rules: nobody moves forward more than two places, so each position only needs to look at a short stretch ahead of where its occupant started. That keeps the count near linear, where comparing all pairs would be n^2.',
    sources: [{ label: 'RFC 4737: Packet Reordering Metrics', url: 'https://www.rfc-editor.org/rfc/rfc4737' }],
  },
  lc128: {
    where: 'Finding unbroken runs of ids',
    how: 'Systems that number things in order need to know where the numbering is unbroken: the longest run of log sequence numbers with no gap, the range of invoice numbers received so far. Compressed integer sets such as Roaring bitmaps also depend on runs, storing a long stretch of consecutive values as a start and a length.\n\nSorting would find runs in n log n. A hash set does it in linear time by starting a count only at values that have no predecessor, so every value is visited at most twice.',
    sources: [{ label: 'Roaring bitmaps with run containers', url: 'https://arxiv.org/abs/1603.06549' }],
  },
  lc41: {
    where: 'The smallest free number',
    how: "Operating systems answer this on every `open` call: the new file descriptor is the lowest number not already in use by the process. Allocators of ports, slots and ticket numbers ask the same question.\n\nA kernel keeps a bitmap for it. This problem asks for the trick you use when you may not allocate even that: since the answer lies between 1 and n + 1, the array's own positions can record which of those values are present. That gives linear time with constant extra memory.",
    sources: [{ label: 'Linux manual: open(2)', url: 'https://man7.org/linux/man-pages/man2/open.2.html' }],
  },

  // Arrays: sorting, selection and intervals
  lc56: {
    where: 'Collapsing overlapping ranges',
    how: 'Calendars merge overlapping meetings into busy blocks. Genomics pipelines merge overlapping regions with a dedicated tool, `bedtools merge`. Web servers apply the same step to byte ranges: the HTTP standard lets a server coalesce overlapping ranges in a request before it answers.\n\nSorting by start puts every overlap next to its neighbour, so one sweep finishes the job in n log n. Comparing every pair of ranges, and repeating until nothing changes, is n^2 or worse.',
    sources: [
      { label: 'bedtools merge', url: 'https://bedtools.readthedocs.io/en/latest/content/tools/merge.html' },
      { label: 'RFC 9110: HTTP range requests', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#name-range-requests' },
    ],
  },
  lc57: {
    where: 'Keeping a sorted set of ranges tidy as new ones arrive',
    how: "When ranges are already sorted and do not overlap, adding one should not mean sorting again. Google's Guava library provides this as `RangeSet`: adding a range merges it with any ranges it connects to. Operating systems do the same when a program maps new memory next to an existing mapping.\n\nThe insert is one pass: copy the ranges that end before the new one, absorb those that overlap it, copy the rest. With the ranges held in a search tree it becomes logarithmic.",
    sources: [{ label: 'Guava: RangeSet explained', url: 'https://github.com/google/guava/wiki/RangesExplained' }],
  },
  'gfg-minimum-platforms': {
    where: 'Peak concurrency: how many at once?',
    how: 'Capacity planning keeps asking this. How many meeting rooms does this schedule need, how many phone lines at the busiest moment, how many licences to cover peak concurrent users. The answer is the largest number of intervals that overlap at any instant.\n\nSorting arrivals and departures separately and sweeping through them in time order counts up on each arrival and down on each departure. The peak of that counter is the answer, in n log n. Checking every pair of intervals is n^2.',
    sources: [
      { label: 'Sweep line algorithm', url: 'https://en.wikipedia.org/wiki/Sweep_line_algorithm' },
      { label: 'Interval scheduling', url: 'https://en.wikipedia.org/wiki/Interval_scheduling' },
    ],
  },
  lc215: {
    where: 'Percentiles without a full sort',
    how: "A p99 latency is the value at one position of the sorted data, and finding one position does not require sorting everything. NumPy's `partition` uses introselect, a guarded quickselect, to put the k-th element in place and split the rest around it in linear time on average.\n\nAt a million samples a sort costs about 20 million comparisons and a selection a few million, and dashboards recompute percentiles constantly. Selection also gives top-k lists: partition once, then sort only the k winners.",
    sources: [{ label: 'NumPy: partition and introselect', url: 'https://numpy.org/doc/stable/reference/generated/numpy.partition.html' }],
  },

  // Arrays: binary search
  lc34: {
    where: 'Finding where a range starts in sorted storage',
    how: "Sorted data is searched for boundaries more often than for single values: the first log entry at or after a timestamp, every row with a given key. Python's `bisect_left` and `bisect_right` are these two searches. Kafka uses a binary search over its offset index to find where in a log file a requested message lives.\n\nEach search is about 20 steps for a million entries and 30 for a billion, which is why index lookups stay fast as data grows.",
    sources: [
      { label: 'Python: bisect', url: 'https://docs.python.org/3/library/bisect.html' },
      { label: 'Kafka: index lookup source', url: 'https://github.com/apache/kafka/blob/trunk/storage/src/main/java/org/apache/kafka/storage/internals/log/AbstractIndex.java' },
    ],
  },
  lc153: {
    where: 'Finding where a ring buffer starts',
    how: 'A ring buffer overwrites its oldest entries, so its contents are a sorted run that has been rotated: the newest record sits just before the oldest. Fixed-size logs and recent-event stores work this way. To read them in order you first need the point where the timestamps drop, which is the minimum.\n\nComparing the middle with the right end tells you which half contains the drop, so the search takes log n steps instead of scanning the whole buffer.',
    sources: [{ label: 'Circular buffer', url: 'https://en.wikipedia.org/wiki/Circular_buffer' }],
  },
  lc33: {
    where: 'Searching a ring buffer by time',
    how: 'Once data lives in a rotated order, as in a ring buffer of timestamped events, plain binary search breaks because the values wrap around. The fix is to notice that at any midpoint one half is still properly sorted, check whether the target lies inside it, and discard the other half.\n\nThe lesson that carries into production is wider than rotation: binary search needs only a rule that safely discards half the candidates, not a fully sorted array.',
    sources: [{ label: 'Circular buffer', url: 'https://en.wikipedia.org/wiki/Circular_buffer' }],
  },
  lc162: {
    where: 'Searching by slope, as optimisers do',
    how: "There is no sorted order here, yet binary search still works, because the slope at the midpoint tells you which side must contain a peak. Numerical optimisers use the same idea to find the best value of a function of one variable. SciPy's golden-section search narrows a bracket around an optimum by comparing a few sample points per step.\n\nTuning one parameter this way, such as a batch size or a cache size, needs a number of trials that grows with the logarithm of the range, not with its size.",
    sources: [{ label: 'SciPy: golden-section search', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.golden.html' }],
  },
  lc4: {
    where: 'Splitting two sorted runs at a matching rank',
    how: 'Finding the element of a given rank across two sorted arrays, without merging them, is the step that makes parallel merging possible. To merge with several threads, each thread needs a cut in both inputs such that everything before the cuts is smaller than everything after. That is the partition this problem searches for.\n\nThe same search answers percentile queries over data kept as separate sorted runs. A merge would read every element. The cut search takes a number of steps logarithmic in the smaller array.',
    sources: [{ label: 'Merge algorithm: parallel merge', url: 'https://en.wikipedia.org/wiki/Merge_algorithm' }],
  },

  // Arrays: binary search on the answer
  lc875: {
    where: 'Searching for the smallest setting that works',
    how: 'Many engineering questions have the form: what is the smallest rate, size or limit that still meets the deadline. If a value works then every larger value works too, so the candidates split into a no region and a yes region, and binary search finds the boundary.\n\n`git bisect` is the best-known tool with this shape. It finds the first bad commit among thousands by testing about a dozen, because every commit after the bug is also bad. Here the test is a single pass over the piles.',
    sources: [{ label: 'git bisect', url: 'https://git-scm.com/docs/git-bisect' }],
  },
  lc1011: {
    where: 'Sizing a pipeline to meet a deadline',
    how: 'This is the question behind a planned data migration: what is the smallest daily quota that moves every batch, in order, within the allowed days. It is also how you size a build agent or a truck: the least capacity that still fits the schedule.\n\nThe capacity cannot be found by a formula because the batches have uneven sizes, but any guess can be checked in one pass. Binary search over the range of possible capacities needs about 30 checks even when that range spans a billion values.',
    sources: [],
  },
  lc410: {
    where: 'Balancing contiguous chunks across workers',
    how: 'Splitting an ordered workload into k contiguous parts so that the heaviest part is as light as possible is a core load-balancing task. It appears when a sorted key space is cut into shards, when a large file is divided among parallel workers, and when chapters are assigned to reviewers.\n\nThe pieces must stay contiguous, so you cannot sort them and deal them out. Guessing the heaviest allowed load and checking it greedily in one pass, inside a binary search, costs n times the logarithm of the total. Trying every way to place the cuts grows exponentially.',
    sources: [],
  },

  // Arrays: 2D
  lc48: {
    where: 'Rotating a photo',
    how: 'Turning an image by 90 degrees is a transpose followed by a flip, and image libraries expose these as separate primitives. Pillow, the Python imaging library, offers `ROTATE_90`, `FLIP_LEFT_RIGHT` and `TRANSPOSE` as methods of one `transpose` call, and a phone applies the same moves when it turns a photo to match how the camera was held.\n\nThe in-place version in this problem works for a square grid and shows the index arithmetic. Avoiding a second copy matters on large data: a 50 megapixel image at 4 bytes per pixel is 200 MB.',
    sources: [{ label: 'Pillow: Image.transpose', url: 'https://pillow.readthedocs.io/en/stable/reference/Image.html' }],
  },
  lc73: {
    where: 'Spreading one bad cell across its row and column',
    how: "Data cleaning does this constantly: one missing or invalid reading can make its whole row and its whole column unusable. The `dropna` method in pandas removes rows or columns that contain a missing value, which needs the same first step: find which rows and columns are affected before changing anything.\n\nThe constant-memory trick, using the first row and column as the notepad, matters when the matrix is too large to copy. The order of operations is the lesson: mark first and change afterwards, or the changes corrupt the marks.",
    sources: [{ label: 'pandas: DataFrame.dropna', url: 'https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.dropna.html' }],
  },
  lc74: {
    where: 'A 2D array is one long array in memory',
    how: 'Languages store a matrix as a single run of memory, row after row, and find cell (r, c) at position r times width plus c. Image buffers, NumPy arrays and screens all work this way. Treating this sorted matrix as one sorted array, and turning the middle index back into a row and a column, is that same arithmetic in reverse.\n\nOne binary search over all the cells takes log(rows * columns) steps. Scanning takes rows times columns.',
    sources: [{ label: 'Row- and column-major order', url: 'https://en.wikipedia.org/wiki/Row-_and_column-major_order' }],
  },
  lc240: {
    where: 'Walking the staircase of a grid sorted both ways',
    how: 'A table that increases along every row and down every column appears whenever two inputs both push a result upward: price by quantity and distance, risk by age and dose. Starting at a corner where one direction grows and the other shrinks, each comparison rules out a whole row or a whole column.\n\nThat is rows plus columns steps. The same walk counts how many cells are below a threshold, which is the building block for finding the k-th smallest value in such a table.',
    sources: [{ label: 'Young tableau', url: 'https://en.wikipedia.org/wiki/Young_tableau' }],
  },

  // Arrays: merging and merge sort
  lc88: {
    where: 'The merge step inside the sorts you already call',
    how: "Java's sort for objects and Python's `sorted` are both Timsort, and V8 moved JavaScript's `Array.prototype.sort` to Timsort in 2018. Timsort finds runs that are already in order and merges them, and merging two sorted runs is this problem.\n\nFilling from the back, as the best solution does, is a real technique too. Timsort has a merge that works from the high end, so that it only needs to copy the smaller run aside. Merging is linear, which is why sorting data that is already in sorted pieces is cheap.",
    sources: [
      { label: 'OpenJDK: TimSort source (mergeLo and mergeHi)', url: 'https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/TimSort.java' },
      { label: 'V8: getting things sorted', url: 'https://v8.dev/blog/array-sort' },
    ],
  },
  'gfg-merge-k-sorted-arrays': {
    where: 'One sorted answer from many sorted sources',
    how: "Picture a shop with stock in 100 warehouses, each holding its own list sorted by price. When a customer sorts by price, the site needs one list in order and must not sort everything again. Search engines face the same task: each shard returns its best hits in order and a coordinator merges them. Lucene's `TopDocs.merge` does it with a priority queue.\n\nStorage engines do the same when they read across sorted files: RocksDB puts many sorted files behind one merging iterator. Merging pairs in rounds, or using a heap, costs N log k for N items in k lists. Adding lists to the result one at a time costs N times k.",
    sources: [
      { label: 'Lucene: TopDocs.merge source', url: 'https://github.com/apache/lucene/blob/main/lucene/core/src/java/org/apache/lucene/search/TopDocs.java' },
      { label: 'RocksDB: merging iterator source', url: 'https://github.com/facebook/rocksdb/blob/main/table/merging_iterator.cc' },
      { label: 'k-way merge algorithm', url: 'https://en.wikipedia.org/wiki/K-way_merge_algorithm' },
    ],
  },
  lc912: {
    where: 'Why standard libraries choose merge-based sorts',
    how: "Merge sort guarantees n log n in the worst case and keeps equal items in their original order. That second property, stability, is what lets you sort a table by one column and then by another without scrambling the first. Java documents its object sort as stable, and JavaScript's sort has been stable in V8 since it moved to Timsort.\n\nMerge sort also works when the data does not fit in memory: sort chunks that do fit, write them out, then merge the files. That is external sorting, the way databases order results larger than RAM.",
    sources: [
      { label: 'Java: Arrays.sort', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html' },
      { label: 'V8: getting things sorted', url: 'https://v8.dev/blog/array-sort' },
      { label: 'k-way merge and external sorting', url: 'https://en.wikipedia.org/wiki/K-way_merge_algorithm' },
    ],
  },
  'gfg-count-inversions': {
    where: 'Measuring how different two rankings are',
    how: "The number of inversions is a standard distance between two orderings, the Kendall tau distance: the count of pairs that the two rankings place in opposite order. Search and recommendation teams use it to compare a new ranking with an old one, or a model's ordering with human judgements.\n\nCounting pairs directly is n^2. Counting them while merge sort merges is n log n: whenever an item from the right half is placed before items still waiting in the left half, each of those waiting items is one inversion.",
    sources: [{ label: 'Kendall tau distance', url: 'https://en.wikipedia.org/wiki/Kendall_tau_distance' }],
  },
  lc493: {
    where: 'Counting pairs across two sorted halves',
    how: 'Once both halves of an array are sorted, any question of the form "how many pairs pass a threshold" can be answered with two pointers that only move forward, because the count for the next left item starts where the previous one stopped. Here the threshold is "more than double".\n\nThis count-during-merge pattern handles a family of reporting questions on ordered data, such as how many earlier readings were more than twice a later one. Mind the arithmetic: doubling an `int` near two billion overflows, so the comparison is done in `long`.',
    sources: [],
  },
  lc315: {
    where: 'A rank for every item, not one total',
    how: 'Sometimes the total number of inversions is not enough and you need the share of each item: for every result, how many later results it should have come after. That shows which items are most out of place between two rankings, or how many competitors each runner overtook.\n\nThe merge still does the counting, but it sorts positions instead of values so that each count can be credited to the item it belongs to. The cost stays n log n. Scanning to the right of every item is n^2.',
    sources: [],
  },

  // ArrayList: building lists
  lc118: {
    where: 'Building each row from the one before',
    how: "Every inner number is the sum of the two above it. Vector graphics use the same row-by-row scheme: de Casteljau's algorithm draws a Bezier curve, the shape behind fonts and SVG paths, by repeatedly blending neighbouring points until one remains.\n\nIn Java each row is an `ArrayList` that grows as you add to it. When it runs out of room it allocates an array half as large again and copies the items across, so appending n items costs about n steps in total.",
    sources: [
      { label: "De Casteljau's algorithm", url: 'https://en.wikipedia.org/wiki/De_Casteljau%27s_algorithm' },
      { label: 'OpenJDK: ArrayList source (grow)', url: 'https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/ArrayList.java' },
    ],
  },
  lc54: {
    where: 'Reading a grid in an order other than row by row',
    how: 'Production code often walks a grid in a special order. JPEG reads each 8 by 8 block of an image in a zigzag, so that the values most likely to be zero end up together and compress well. Spiral order belongs to the same family: a fixed path defined by boundaries that tighten.\n\nThe skill being tested is boundary bookkeeping. Four limits, each moved inward after its edge is walked, visit every cell once with no array of visited flags. The single-row and single-column cases are where implementations break.',
    sources: [{ label: 'JPEG: zigzag ordering', url: 'https://en.wikipedia.org/wiki/JPEG' }],
  },
  lc229: {
    where: 'Finding heavy hitters in a stream with a few counters',
    how: 'A stream of events is too large to count every distinct value, yet you still want the values that make up a large share: the client sending a third of all requests, the query behind most of the load. The Misra-Gries summary finds every value above a 1/k share using k - 1 counters, and this problem is the k = 3 case.\n\nThe counters only nominate candidates, so a second pass confirms them. Redis offers a related structure for the same job, a Top-K sketch.',
    sources: [
      { label: 'Misra-Gries summary', url: 'https://en.wikipedia.org/wiki/Misra%E2%80%93Gries_summary' },
      { label: 'Redis: Top-K', url: 'https://redis.io/docs/latest/develop/data-types/probabilistic/top-k/' },
    ],
  },
  lc442: {
    where: 'Has this already been added?',
    how: "A shopping cart starts as a list of lines. The moment a customer adds a product that is already there, the cart has to notice the duplicate and raise the quantity instead of adding a second line. Scanning the list is fine for five items and slow for a bulk order of thousands, which is why carts are usually keyed by product id in a map. Java's `LinkedHashMap` gives constant-time lookup and still remembers the order of insertion.\n\nThis problem shows the same idea with no extra structure: because every value is a valid position, the array itself can record what has been seen.",
    sources: [{ label: 'Java: LinkedHashMap', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html' }],
  },
  lc78: {
    where: 'Every combination of a few options',
    how: 'Reports often need totals for every combination of a few dimensions: by region, by product, by both, by neither. SQL has this built in: `GROUP BY CUBE` over n columns computes all 2^n groupings. Test tooling builds the same power set to try every combination of feature flags.\n\nThe iterative method here doubles the list once per item, which is the simplest way to see why the count is 2^n. That growth is the practical warning: 20 options already give about a million subsets, so real systems cap the number of dimensions.',
    sources: [{ label: 'PostgreSQL: GROUPING SETS, CUBE and ROLLUP', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html' }],
  },
  lc347: {
    where: 'Trending lists',
    how: 'Most-searched terms, top-selling products and the errors that fire most often are all top-k by frequency. The exact method is the one here: count with a hash map, then avoid sorting every distinct value. Because no count can exceed n, values can be dropped into buckets indexed by count and read from the highest bucket down, which is linear.\n\nAt very large scale the counting itself becomes the cost, so systems switch to approximate counters. Redis ships a Top-K structure for that purpose.',
    sources: [{ label: 'Redis: Top-K', url: 'https://redis.io/docs/latest/develop/data-types/probabilistic/top-k/' }],
  },

  // Strings: two pointers and in-place edits
  lc151: {
    where: 'Normalising whitespace, as every browser does',
    how: 'Before text can be processed it has to be split into words and cleaned of stray spaces. Browsers do this on every page: with the default CSS `white-space` setting, runs of spaces and line breaks in the HTML collapse into a single space. Search indexing and command-line parsing start with the same step.\n\nThe in-place version is worth knowing too. Reversing the whole text and then each word puts the words in reverse order with no second buffer, the same reversal idea as rotating an array.',
    sources: [{ label: 'MDN: white-space', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/white-space' }],
  },
  lc443: {
    where: 'Run-length encoding in file formats',
    how: 'Replacing a run of repeated values with the value and a count is one of the oldest compression methods and is still in daily use. Fax machines used it for rows of white pixels. The Parquet format, common in data warehouses, has a run-length encoding for columns with many repeats, so a long stretch of identical country codes is stored as one value and one count.\n\nThe read-index and write-index technique is what lets it work in place: the output is never longer than the input that has already been read.',
    sources: [
      { label: 'Apache Parquet: encodings', url: 'https://parquet.apache.org/docs/file-format/data-pages/encodings/' },
      { label: 'Run-length encoding', url: 'https://en.wikipedia.org/wiki/Run-length_encoding' },
    ],
  },
  lc5: {
    where: 'Palindromes in DNA',
    how: "In genetics a palindromic sequence is one that reads the same on both strands, and such sites matter: many restriction enzymes, the molecular scissors of biotechnology, cut DNA at palindromic sequences. Scanning a genome for them is this problem with a four-letter alphabet.\n\nExpanding from each centre is n^2 in the worst case with constant memory, which is fine for a gene. For much longer inputs there is Manacher's algorithm, which reuses earlier expansions to reach linear time.",
    sources: [
      { label: 'Palindromic sequence', url: 'https://en.wikipedia.org/wiki/Palindromic_sequence' },
      { label: 'Longest palindromic substring', url: 'https://en.wikipedia.org/wiki/Longest_palindromic_substring' },
    ],
  },

  // Strings: sliding window
  lc3: {
    where: 'Remembering where each thing was last seen',
    how: 'The best solution keeps, for every character, the position where it last appeared, and uses that to move the window in one jump. Compressors work the same way. The deflate algorithm behind gzip and PNG slides a window over recent data and keeps a table of the latest positions of short byte sequences, so that it can find repeats without searching.\n\nThe table turns a backwards search through the window into one lookup, which is what makes fast compression possible.',
    sources: [{ label: 'zlib: the deflate algorithm', url: 'https://github.com/madler/zlib/blob/master/doc/algorithm.txt' }],
  },
  lc424: {
    where: 'The longest stretch that is nearly uniform',
    how: 'Allowing k replacements means asking for the longest window where all but k items agree. Quality checks have this shape: the longest run of a production line with at most k defects, the longest stretch of a signal that holds one level apart from a few glitches.\n\nA window plus a count per letter answers it in one pass. The window is valid while its length minus the count of its most common letter is at most k, so nothing is ever scanned twice.',
    sources: [],
  },
  lc567: {
    where: 'A fingerprint that updates as the window slides',
    how: 'Comparing the letter counts of a fixed-size window with a target is fingerprint matching, and the important part is updating the fingerprint in constant time when the window moves: add the letter that enters, remove the one that leaves. Rolling hashes do the same for content. rsync uses one to find blocks that a file already shares with its older copy, so it sends only the differences.\n\nRecounting every window from scratch costs the text length times the pattern length. The rolling update makes it the text length alone.',
    sources: [{ label: 'Rolling hash, including its use in rsync', url: 'https://en.wikipedia.org/wiki/Rolling_hash' }],
  },
  lc438: {
    where: 'Finding every place a fingerprint matches',
    how: 'Reporting all matching positions, not just whether one exists, is how document fingerprinting works. A detector slides a window across a text, fingerprints each position, and looks for the same fingerprints elsewhere. The winnowing method behind the MOSS system for detecting copied code is built on this.\n\nThe letter counts of the window change by one entering and one leaving character per step, so finding every match is a single pass over the text.',
    sources: [{ label: 'Winnowing: local algorithms for document fingerprinting', url: 'https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf' }],
  },
  lc76: {
    where: 'The tightest passage that contains every search term',
    how: 'Search engines care about how close together the query words appear, because a document where they sit in one sentence is usually more relevant than one where they are pages apart. Finding the shortest span that contains all the terms is this problem. Lucene exposes proximity matching of this kind as interval queries, and the same span makes a good result snippet.\n\nThe window grows until it covers everything, then shrinks from the left while it still does. Each character enters and leaves once, so the scan is linear in the document.',
    sources: [{ label: 'Lucene: interval queries', url: 'https://lucene.apache.org/core/9_9_0/queries/org/apache/lucene/queries/intervals/package-summary.html' }],
  },

  // Strings: counting characters
  lc49: {
    where: 'Grouping by a canonical form',
    how: 'Two things belong together when they reduce to the same normal form. For anagrams the form is the sorted letters. For web pages it is the canonical URL: Google groups pages with the same content under one canonical address so that duplicates are indexed once.\n\nA hash map from normal form to group does the work in one pass, which is also how a database runs `GROUP BY` with a hash aggregate. Comparing every pair of items to see whether they match would be n^2.',
    sources: [{ label: 'Google Search: canonical URLs', url: 'https://developers.google.com/search/docs/crawling-indexing/canonicalization' }],
  },
  'hr-sherlock-valid-string': {
    where: 'A count of counts',
    how: 'This problem counts how often each letter appears, then how often each count appears. That second-level tally has a name in statistics: frequencies of frequencies. Good-Turing estimation uses it to judge how likely an unseen word is, which matters for language models and for estimating how many species a survey missed.\n\nIn data quality work the same tally answers whether groups are evenly sized apart from one outlier. Both passes are linear, and the second runs over at most 26 values.',
    sources: [{ label: 'Good-Turing frequency estimation', url: 'https://en.wikipedia.org/wiki/Good%E2%80%93Turing_frequency_estimation' }],
  },

  // Strings: ordering and greedy scans
  lc763: {
    where: 'Cutting work where nothing spans the cut',
    how: "Each letter here has a first and a last position, and a cut is allowed only where no letter's range is still open. Compilers run the same analysis on variables: linear-scan register allocation tracks the first and last use of each one, and a point where no range is open is a point where registers can be reused freely.\n\nBatch systems use the idea to split a log into chunks that can run in parallel because no key appears in two chunks. One pass to record last positions and one pass to cut is all it takes.",
    sources: [{ label: 'Register allocation: linear scan', url: 'https://en.wikipedia.org/wiki/Register_allocation' }],
  },
  lc179: {
    where: 'Custom sort orders must be consistent',
    how: 'Sorting by a custom rule is everyday work: file managers place file10 after file9, and version lists put 1.10 after 1.9. The rule here, compare a followed by b against b followed by a, works because it gives a consistent ordering.\n\nThat consistency is a production concern. Java requires a comparator to impose a total ordering, and its sort can throw "Comparison method violates its general contract" when a comparator says a is before b, b before c and c before a. The cost is the usual n log n comparisons, each a short string comparison.',
    sources: [
      { label: 'Java: Comparator', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html' },
      { label: 'Natural sort order', url: 'https://en.wikipedia.org/wiki/Natural_sort_order' },
    ],
  },
  lc32: {
    where: 'Bracket matching in editors',
    how: 'Every code editor has to know which brackets pair up, and it must stay fast in files with hundreds of thousands of them. The VS Code team wrote about rebuilding bracket pair colouring so that large files no longer slow it down.\n\nThis problem is the validation half of that job: find the longest stretch where every bracket has a partner. Two passes with two counters do it in linear time and constant memory, where a stack needs memory in proportion to the nesting depth.',
    sources: [{ label: 'VS Code: bracket pair colorization 10,000x faster', url: 'https://code.visualstudio.com/blogs/2021/09/29/bracket-pair-colorization' }],
  },

  // Strings: parsing and simulation
  lc8: {
    where: 'Every place a program reads a number from text',
    how: "Reading digits until the first character that is not one is how JavaScript's `parseInt` treats '42px', and it is how C's `atoi` reads input. The dangerous part is the range. In C the result of `atoi` is undefined when the value does not fit, so code that reads sizes and lengths from untrusted text has to check the range itself.\n\nClamping, as this problem requires, means checking before each multiplication whether the next digit would pass the limit. It is one pass with no library calls.",
    sources: [
      { label: 'MDN: parseInt', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/parseInt' },
      { label: 'C reference: atoi', url: 'https://en.cppreference.com/w/c/string/byte/atoi' },
    ],
  },
  lc12: {
    where: 'Numbering lists in CSS',
    how: 'Browsers convert integers to Roman numerals whenever a list uses `list-style-type: upper-roman`. The CSS Counter Styles specification defines Roman numerals as an additive system: a table of values and symbols, 1000 M, 900 CM, 500 D and so on, used greedily from the largest value down. That is the algorithm you write here.\n\nBecause the table is fixed, the work does not grow with the size of the number: at most a few symbols per decimal digit.',
    sources: [{ label: 'W3C: CSS Counter Styles, additive systems', url: 'https://www.w3.org/TR/css-counter-styles-3/' }],
  },
  lc6: {
    where: 'A classical cipher, and reading data in a repeating pattern',
    how: 'Writing text in a zigzag across rows and reading it row by row is the rail fence cipher, a transposition cipher simple enough to break by hand. What survives in modern code is the index arithmetic: data laid out in a repeating cycle, where the position inside the cycle decides which stream a value belongs to.\n\nInterleaved audio channels and striped storage are read with the same kind of calculation. Appending each character to the builder for its row is one pass, with no grid to allocate.',
    sources: [{ label: 'Rail fence cipher', url: 'https://en.wikipedia.org/wiki/Rail_fence_cipher' }],
  },
  lc165: {
    where: 'How package managers decide which version is newer',
    how: 'Dependency tools compare versions part by part as numbers, not as text, which is why 1.10.0 is newer than 1.9.0 although it sorts earlier alphabetically. The Semantic Versioning specification defines this precedence, and npm and pnpm apply it every time they resolve a dependency range.\n\nA two-pointer parse reads both strings once and builds no arrays. Missing parts count as zero, so 1.0 and 1 are equal, which is the edge that plain string comparison gets wrong.',
    sources: [{ label: 'Semantic Versioning: precedence', url: 'https://semver.org/' }],
  },
  lc43: {
    where: 'Numbers too big for the processor',
    how: "Cryptography works with integers thousands of bits long, and money systems must never round, so languages provide arbitrary-precision types such as Java's `BigInteger` and JavaScript's `BigInt`. Inside, a number is an array of digits and multiplication starts as the schoolbook method you implement here.\n\nSchoolbook multiplication is n^2 in the number of digits. OpenJDK's `BigInteger` switches to Karatsuba's faster method once both numbers reach 80 machine words, and to Toom-Cook at 240, because for large enough inputs the quadratic cost dominates.",
    sources: [{ label: 'OpenJDK: BigInteger source (multiplication thresholds)', url: 'https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/math/BigInteger.java' }],
  },
  lc68: {
    where: 'Line breaking, as browsers and typesetters do it',
    how: 'Fitting words into lines of a fixed width is what a browser does for every paragraph, and `text-align: justify` then spreads the leftover space between the words of each line. The greedy rule here, take as many words as fit and then share out the gaps, is the standard first-fit method.\n\nTeX goes further with the Knuth-Plass algorithm, which looks at the whole paragraph so that no single line ends up very loose. The greedy method is one pass over the words. The optimal one has to weigh many possible break points against each other, so it costs more.',
    sources: [
      { label: 'MDN: text-align', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/text-align' },
      { label: 'Line wrap and word wrap', url: 'https://en.wikipedia.org/wiki/Line_wrap_and_word_wrap' },
    ],
  },

  // Strings: pattern matching
  'gfg-longest-prefix-suffix': {
    where: 'The table behind fast text search',
    how: 'The longest prefix of a string that is also its suffix measures how the string overlaps with itself. Computing it for every prefix gives the failure table of the Knuth-Morris-Pratt algorithm, and the same self-overlap idea underlies the search routines in system libraries.\n\nIt also reveals repetition. If a string of length n overlaps itself by k characters, it repeats with period n - k, which is how software can tell that a log line, a DNA segment or a signal is one unit repeated. The table is built in a single pass.',
    sources: [{ label: 'Knuth-Morris-Pratt algorithm', url: 'https://en.wikipedia.org/wiki/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm' }],
  },
  lc28: {
    where: 'What indexOf and grep do',
    how: "Finding one string inside another is among the most heavily used routines in computing, and the simple scan can be slow: on text such as aaaa...ab it reads the same characters again and again and costs the text length times the pattern length. Production libraries avoid that. glibc and Rust's standard library use the Two-Way algorithm, and GNU grep uses Boyer-Moore, which can skip parts of the text without reading them.\n\nAll of them rest on the idea KMP teaches: study the pattern first, so that after a mismatch the search never moves backwards in the text.",
    sources: [
      { label: 'Two-way string-matching algorithm', url: 'https://en.wikipedia.org/wiki/Two-way_string-matching_algorithm' },
      { label: 'Rust: substring search source', url: 'https://github.com/rust-lang/rust/blob/master/library/core/src/str/pattern.rs' },
      { label: 'Why GNU grep is fast', url: 'https://lists.freebsd.org/pipermail/freebsd-current/2010-August/019310.html' },
    ],
  },
  lc214: {
    where: 'Reusing a matching table to answer a different question',
    how: 'The shortest palindrome is found by asking how long a prefix of the text is already a palindrome, and that question becomes a self-overlap computation on the text joined with its reverse. It is a good example of how production engineers work: no new algorithm, an existing linear-time tool applied to a rearranged input.\n\nThe simple method tests every prefix for being a palindrome, which is n^2. On a 100,000-character input that is the difference between a few milliseconds and several seconds.',
    sources: [{ label: 'Knuth-Morris-Pratt algorithm', url: 'https://en.wikipedia.org/wiki/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm' }],
  },
}
