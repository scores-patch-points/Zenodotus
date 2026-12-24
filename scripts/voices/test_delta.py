import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from delta import against, compare, library_words, timed, tokens

W = lambda s: [(t, float(i), i + 1.0) for i, t in enumerate(tokens(s))]


class Delta(unittest.TestCase):
    def test_same_words_agree_whatever_the_punctuation(self):
        d = compare(W("Well, I don't know."), W("well I don’t know"))
        self.assertEqual((d["agreement"], d["places"]), (1.0, []))

    def test_a_difference_is_kept_with_both_sides_and_its_time(self):
        d = compare(W("we came out to California"), W("we come out to California"))
        self.assertEqual(d["places"], [{"a": "came", "b": "come", "start": 1.0, "end": 2.0}])

    def test_invented_words_show_as_one_side_only(self):
        d = compare(W("yes sir thank you for watching"), W("yes sir"))
        self.assertEqual((d["only_a"], d["only_b"], d["unlike"]), (1, 0, 0))
        self.assertEqual((d["places"][0]["a"], d["agreement"]), ("thank you for watching", 0.5))

    def test_neighbouring_edits_are_one_place(self):
        self.assertEqual(len(compare(W("a b c d"), W("a x y z w d"))["places"]), 1)

    def test_swapping_sides_changes_no_rate(self):
        x, y = W("the wind blew all night long"), W("wind blew it all the night")
        self.assertEqual(compare(x, y)["agreement"], compare(y, x)["agreement"])

    def test_silence_on_both_sides_is_no_rate_not_perfect(self):
        self.assertIsNone(compare([], [])["agreement"])

    def test_scripts(self):
        self.assertEqual(tokens("我想家。"), ["我", "想", "家"])
        self.assertEqual(tokens("मेरा घर"), ["मेरा", "घर"])
        self.assertEqual(tokens("بيتي بعيد"), ["بيتي", "بعيد"])

    def test_segments_without_word_times_use_the_segment(self):
        self.assertEqual(timed([{"start": 1, "end": 4, "text": "My home"}]), [("my", 1, 4), ("home", 1, 4)])

    def test_human_transcript_drops_notes_and_labels_only(self):
        xml = '<tei2><body><tei2><text><div><p><hi rend="bold">AFS 1</hi></p><p>Fountain Hughes:  Talk to who? [<hi>laughs</hi>]</p><p>He said: go home</p></div></text></tei2></body></tei2>'
        with tempfile.NamedTemporaryFile("w", suffix=".xml") as f:
            f.write(xml); f.flush()
            words, removed = library_words(f.name, ["Hughes, Fountain"])
        self.assertEqual((words, removed), ("talk to who he said go home".split(), {"Fountain Hughes": 1}))
        self.assertEqual(against(W("talk to you he said go home"), words)["errors"], 1)


if __name__ == "__main__":
    unittest.main()
