import { decode, encode } from 'he';
import showdown from 'showdown';

/** @constant {number} NOT_CHOSEN_FEEDBACK_INDEX Index for not chosen feedback */
const NOT_CHOSEN_FEEDBACK_INDEX = 2;

/** Class for text utility functions */
export default class UtilText {
  /**
   * Convert HTML content into a single line of plain text.
   * @param {string} html HTML content to convert to plain text.
   * @returns {string} Plain text representation of the HTML content.
   */
  static HTMLtoPlainTextLine(html) {
    html = UtilText.toPlainText(html);

    return html
      .replace(/[\n\r]/g, ' ')
      .replace(/\s\s+/g, ' ')
      .trim();
  }

  /**
   * Decode HTML to plain text.
   * @param {string} html HTML.
   * @returns {string} Text decoded from HTML. Careful, can contain HTML tags!
   */
  static decodeForText(html) {
    return decode(html);
  }

  /**
   * Encode text to be printable as HTML.
   * @param {string} text Text.
   * @returns {string} Text encoded for HTML display.
   */
  static encodeForHTML(text) {
    return encode(text);
  }

  /**
   * Convert markdown to html.
   * @param {string} markdown Markdown text.
   * @param {object} [options] Options.
   * @param {boolean} [options.separateWithBR] True separate parapgraphs with breaks.
   * @returns {string} HTML text.
   */
  static markdownToHTML(markdown, options = {}) {
    const converter = new showdown.Converter();
    let html = converter.makeHtml(markdown);

    if (options.separateWithBR) {
      html = html
        .replace(/<\/p>(\n)?<p>/g, '\n\n')
        .replace(/<(\/)?p>/g, '')
        .replace(/\n/g, '<br />');
    }

    return html;
  }

  /**
   * Stringify the list item fields.
   * Will result in something along the lines of
   * `*answerOption:chosenFeedback:notChosenFeedback`
   * where * indicates correct answer option, feedback is optional
   * @param {H5PEditor.Group} item List item.
   * @returns {string} Stringified list item fields.
   */
  static stringifyAnswerOption(item) {
    const isCorrect = H5PEditor.findField('correct', item)?.value ?? false;
    let option = isCorrect ? '*' : '';

    const text = H5PEditor.findField('text', item)?.value || '';
    option = `${option}${UtilText.HTMLtoPlainTextLine(text)}`;

    const notChosenFeedback = H5PEditor.findField(
      'hintAndFeedback/notChosenFeedback', item,
    )?.value;

    const chosenFeedback = H5PEditor.findField(
      'hintAndFeedback/chosenFeedback', item,
    )?.value || (notChosenFeedback ? '' : undefined);

    if (chosenFeedback !== undefined) {
      option = `${option}:${UtilText.HTMLtoPlainTextLine(chosenFeedback)}`;
    }

    if (notChosenFeedback) {
      option = `${option}:${UtilText.HTMLtoPlainTextLine(notChosenFeedback)}`;
    }

    return option;
  }

  /**
   * Parse answer option text line to extract relevant information.
   * @param {string} textline The text line containing the answer option information.
   * @returns {object} An object containing the parsed answer option details.
   * @property {string} text The HTML-encoded option text.
   * @property {boolean} correct Indicates whether the option is correct.
   * @property {object} hintAndFeedback An object containing feedback for the option.
   * @property {string} hintAndFeedback.chosenFeedback Feedback for chosen (selected) option.
   * @property {string} hintAndFeedback.notChosenFeedback Feedback for not chosen (deselected) option.
   */
  static parseAnswerOption(textline) {
    const isCorrect = textline.indexOf('*') === 0;
    const optionTextRaw = isCorrect ? textline.substring(1) : textline;
    const splits = optionTextRaw.split(':');
    const notChosenFeedback = splits.length > NOT_CHOSEN_FEEDBACK_INDEX ? splits.pop() : '';
    const chosenFeedback = splits.length > 1 ? splits.pop() : '';
    const optionText = `<p>${UtilText.encodeForHTML(splits.join(':'))}</p>\n`;

    return {
      text: optionText,
      correct: isCorrect,
      hintAndFeedback: {
        chosenFeedback: chosenFeedback,
        notChosenFeedback: notChosenFeedback,
      },
    };
  }

  /**
   * Decode HTML entities and strip HTML tags until none are left, so the result is safe as text and as HTML.
   * @param {string} input Text, may contain HTML and HTML entities.
   * @returns {string} Plain text.
   */
  static toPlainText(input) {
    if (typeof input !== 'string') {
      return '';
    }

    // Template content is inert, so no scripts or event handlers will run while parsing
    const template = document.createElement('template');

    let text = input;
    let previousText;
    do {
      previousText = text;
      template.innerHTML = previousText;
      text = template.content.textContent;
    } while (text !== previousText);

    return text;
  }
}
