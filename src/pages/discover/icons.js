import { icon, studyIcons } from '../../assets/highlightIcons'

export const discoverIcons = {
  bell: icon(
    '<path d="M7 13Q15 14 25 13Q25 17 28 21Q29 23 26 23H6Q3 23 4 21Q6 18 7 13Z"/>',
    '<path d="M7 13a9 9 0 0 1 18 0Q25 17 28 21Q29 23 26 23H6Q3 23 4 21Q7 17 7 13Z M12.5 27Q16 30 19.5 27"/>',
  ),
  folder: icon(
    '<path d="M4 25L7 15Q7.4 13 10 13H27Q30 13 29 16L26 24Q25.5 26 23 26H6Q4 26 4 25Z"/>',
    '<path d="M4 25V8Q4 5 7 5H12L15 8H23Q26 8 26 11 M4 25L7 15Q7.4 13 10 13H27Q30 13 29 16L26 24Q25.5 26 23 26H6Q4 26 4 25Z"/>',
  ),
  crown: icon(
    '<path d="M4 13L10 15L16 11L22 15L28 13L26 22H6Z"/>',
    '<path d="M3 9L10 13.5 16 4 22 13.5 29 9 26 22H6Z M7 27H25"/>',
  ),
  about: icon(
    '<circle cx="18.7" cy="17.7" r="9.25"/>',
    '<path d="M4 15A12 12 0 1 1 22 25.4Q18 28 12 26.5L5 28 6.5 22.5Q4 19 4 15Z M16 14V21"/>' +
    '<circle cx="16" cy="9.5" r="0.58"/>',
  ),

  practice: icon(
    '<path d="M9 23L10.5 15 22.5 3.5Q24 2 26 4L28 6Q30 8 28.5 10L17 21Z"/>',
    '<path d="M17 4H7Q4 4 4 7V25Q4 28 7 28H24Q27 28 27 25V16 M10 22L11.5 16 23 4.5Q24.5 3 26 4.5L27.5 6Q29 7.5 27.5 9L16 20.5Z M21 7L25 11"/>',
  ),
  courses: icon(
    '<path d="M16 9Q21 5 29 5V23Q21 23 16 27Z"/>',
    '<path d="M16 9Q11 5 3 5V23Q11 23 16 27Q21 23 29 23V5Q21 5 16 9V27 M20 15L22 17 26 12.5"/>',
  ),
  chart: icon(
    '<rect x="11.75" y="4" width="8.5" height="23.5" rx="1.85"/>',
    '<rect x="2.75" y="16.5" width="6.1" height="11" rx="1.5"/>' +
    '<rect x="12.6" y="4" width="6.8" height="23.5" rx="1.65"/>' +
    '<rect x="23.15" y="11.5" width="6.1" height="16" rx="1.5"/>',
  ),
  thesis: icon(
    '<path d="M5 16Q15 16 27 14V26Q27 29 24 29H8Q5 29 5 26Z"/>',
    '<path d="M18 3H8Q5 3 5 6V26Q5 29 8 29H24Q27 29 27 26V12L18 3V9Q18 12 21 12H27 M10 16H21 M10 21H18"/>',
  ),
  guide: icon(
    '<path d="M13 4H26V21H13Q12 21 12 20V5Q12 4 13 4Z"/>',
    '<path d="M5 24.5V8Q5 4 9 4H26V21H8.5A3.5 3.5 0 0 0 8.5 28H26 M25 21V28 M10.5 4V14L14 11.5 17.5 14V4"/>',
  ),
  calculator: studyIcons.calculator,
  requirements: icon(
    '<circle cx="17.5" cy="19" r="9.35"/>',
    '<path d="M10 6H8Q5 6 5 9V26Q5 29 8 29H24Q27 29 27 26V9Q27 6 24 6H22 M11 18L14.5 21.5 21.5 14.5"/>' +
    '<rect x="10.5" y="3" width="11" height="6" rx="2"/>',
  ),
  graduation: studyIcons.graduation,

  printer: icon(
    '<path d="M3 18H29V20Q29 23 26 23H24V27.5Q24 29 22.5 29H9.5Q8 29 8 27.5V23H6Q3 23 3 20Z"/>',
    '<path d="M8 10V3H24V10 M8 23H6Q3 23 3 20V13Q3 10 6 10H26Q29 10 29 13V20Q29 23 26 23H24 M22 14H24"/>' +
    '<rect x="8" y="18" width="16" height="11" rx="1.4"/>',
  ),
  calendar: icon(
    '<path d="M4 16H28V24Q28 28 24 28H8Q4 28 4 24Z"/>',
    '<rect x="4" y="6" width="24" height="22" rx="3.6"/>' +
    '<path d="M10 3V9 M22 3V9 M4 13H28"/>' +
    '<circle cx="10" cy="18.5" r="0.48"/>' +
    '<circle cx="16" cy="18.5" r="0.48"/>' +
    '<circle cx="22" cy="18.5" r="0.48"/>' +
    '<circle cx="10" cy="23" r="0.48"/>' +
    '<circle cx="16" cy="23" r="0.48"/>' +
    '<circle cx="22" cy="23" r="0.48"/>',
  ),
  parcel: icon(
    '<path d="M16 15L28 9V23L16 29Z"/>',
    '<path d="M4 9L16 3 28 9V23L16 29 4 23Z M4 9L16 15 28 9 M16 15V29 M10 6L22 12V17"/>',
  ),
  map: icon(
    '<path d="M20.5 8L29 4V24L20.5 28 18.5 27V7Z"/>',
    '<path d="M3 8L11.5 4 20.5 8 29 4V24L20.5 28 11.5 24 3 28Z M11.5 4V24 M20.5 8V28"/>',
  ),
  classroom: icon(
    '<path d="M10 6L22 3V29L10 26Z"/>',
    '<path d="M5 26V8Q5 6 7 6H10 M22 6H25Q27 6 27 8V26 M2.5 26H10L22 29V3L10 6V26 M22 26H29.5"/>' +
    '<circle cx="18" cy="16" r="0.5"/>',
  ),
  lecture: icon(
    '<path d="M3.5 11H28.5V19Q28.5 21.5 26 21.5H6Q3.5 21.5 3.5 19Z"/>',
    '<path d="M2 4.5H30 M3.5 4.5V19Q3.5 21.5 6 21.5H26Q28.5 21.5 28.5 19V4.5 M16 21.5V28 M10 28H22 M9 11H19"/>',
  ),
  teacher: icon(
    '<circle cx="21" cy="20" r="7.9"/>',
    '<circle cx="12" cy="9" r="5.5"/>' +
    '<path d="M3 27Q3 18 12 18H13 M25.5 24.5L29 28"/>' +
    '<circle cx="21" cy="20" r="6.4"/>',
  ),

  exchange: icon(
    '<path d="M12.4 21.8L27.5 4Q28.6 3.2 28.3 4.8L21.5 27Q21 28.8 19.6 27.6Z"/>',
    '<path d="M3.2 13.8L27.2 3.6Q28.9 2.9 28.4 4.8L21.4 27Q21 28.6 19.6 27.6L12.4 21.8 8.5 25V17.5L3 15.6Q1.4 14.8 3.2 13.8Z M8.5 17.5L28 4 12.4 21.8"/>',
  ),
  transfer: icon(
    '<rect x="7" y="16.5" width="19" height="9.5" rx="2.75"/>',
    '<path d="M6 11H26 M19.5 4.5L26 11 19.5 17.5 M26 21H6 M12.5 14.5L6 21 12.5 27.5"/>',
  ),
  trophy: icon(
    '<path d="M8 7H24V13Q24 21 16 21Q8 21 8 13Z"/>',
    '<path d="M8 4H24V13Q24 21 16 21Q8 21 8 13Z M8 7H3Q3 17 9 17 M24 7H29Q29 17 23 17 M16 21V28 M10 28H22"/>',
  ),
  certificate: icon(
    '<circle cx="21.3" cy="18.5" r="8"/>',
    '<path d="M13 25H6Q3 25 3 22V8Q3 5 6 5H26Q29 5 29 8V11 M8 11H16 M8 16H12 M18.5 23V29L22 27 25.5 29V23"/>' +
    '<circle cx="22" cy="18" r="6"/>',
  ),
}
