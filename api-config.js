    // Airtable Configuration
    AIRTABLE_BASE_ID: 'apptAYbhUd8wcsw1c',
    AIRTABLE_TABLE_NAME: 'Users',
    AIRTABLE_TOKEN: 'patLVaRrTSeWb3sFi.5d72ab2ebe70d1444f2d26a70786b6739bbb5becd7b35522768dd3f13bf5e77d',

    get SCRIPT_URL() {
        return `https://api.airtable.com/v0/${this.AIRTABLE_BASE_ID}/${encodeURIComponent(this.AIRTABLE_TABLE_NAME)}`;
    }
};

window.API_CONFIG = API_CONFIG;
