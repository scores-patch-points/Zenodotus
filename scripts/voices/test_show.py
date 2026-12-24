import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delta, show

seg = lambda *texts: [{"text": t, "start": float(i), "end": i + 1.0} for i, t in enumerate(texts)]
REC = {"title": "T", "from": "F", "spoken_to": "S", "seconds": 61, "checked_by_a_person": False, "original": {"item": "I", "sound": "U", "sha256": "0"},
       "hearings": {"a": {"model": "A"}, "b": {"model": "B"}}}


def shown(a, b, differs):
    (ta, xa, wa), (tb, xb, wb) = show.lay(seg(*a)), show.lay(seg(*b))
    rows = show.places(ta, xa, tb, xb, wa, wb)
    page = show.render(REC, ta, rows, [{"differs": differs, "why": "changes the reading" if differs else "the reading is the same"}] * len(rows))
    return page.split("\n---\n")[1].strip(), page


class Show(unittest.TestCase):
    def test_words_are_cut_as_the_delta_cuts_them(self):
        for t in ["Well, I don't know—o'er there.", "the boys' camp, 28th", "他们走了 yes", "e\u0301t\u00e9 'tis"]:
            self.assertEqual([x[0] for x in show.spans(t)], delta.tokens(t))

    def test_one_text_where_they_agree(self):
        self.assertEqual(shown(["We came out.", "It was cold."], ["we came out it was cold"], True)[0], "We came out. It was cold.")

    def test_both_where_it_matters(self):
        self.assertEqual(shown(["some rural cotton, to me"], ["some world cotton to me"], True)[0], "some [rural | world] cotton, to me")

    def test_a_word_only_one_heard(self):
        self.assertEqual(shown(["it was cold"], ["it was very cold"], True)[0], "it was [– | very] cold")
        self.assertEqual(shown(["it was"], ["it was cold"], True)[0], "it was [– | cold]")
        self.assertEqual(shown(["it was very cold"], ["it was cold"], True)[0], "it was [very | –] cold")

    def test_a_difference_that_makes_none_is_listed_not_dropped(self):
        text, page = shown(["I want to go"], ["I wanna go"], False)
        self.assertEqual(text, "I want to go")
        self.assertIn("- 0:00 want to | wanna", page)

    def test_with_no_reader_every_difference_is_shown(self):
        os.environ.pop("PANINI_READER", None)
        self.assertTrue(show.judge("en", "x", [{}])[0]["differs"])


if __name__ == "__main__":
    unittest.main()
