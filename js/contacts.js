$(document).ready(function() {
    $('#addContactForm').on('submit', function(e) {
        e.preventDefault();
        addContact();
    });

    loadContacts();

    setupContactAutocomplete();
});

function getContacts() {
    const contactsJson = localStorage.getItem('contacts');
    return contactsJson ? JSON.parse(contactsJson) : [];
}

function saveContacts(contacts) {
    localStorage.setItem('contacts', JSON.stringify(contacts));
}

function addContact() {
    const name = $('#contactName').val().trim();
    const email = $('#contactEmail').val().trim();

    if (!name || !email) {
        showErrorMessage('Por favor, completa todos los campos', 'addContactMessage');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showErrorMessage('Por favor, ingresa un email válido', 'addContactMessage');
        return;
    }

    const contacts = getContacts();
    const existingContact = contacts.find(c => c.email.toLowerCase() === email.toLowerCase());
    
    if (existingContact) {
        showErrorMessage('Este contacto ya existe en tu lista', 'addContactMessage');
        return;
    }

    const newContact = {
        id: Date.now().toString(),
        name: name,
        email: email,
        dateAdded: new Date().toISOString()
    };

    contacts.push(newContact);
    saveContacts(contacts);

    showSuccessMessage(`Contacto "${name}" agregado exitosamente`, 'addContactMessage');

    $('#addContactForm')[0].reset();

    loadContacts();

    setupContactAutocomplete();
}

function loadContacts() {
    const contacts = getContacts();
    const contactsList = $('#contactsList');

    if (contacts.length === 0) {
        contactsList.html(`
            <div class="text-center text-muted py-4">
                <p>No tienes contactos guardados</p>
                <small>Agrega contactos para realizar transferencias más rápido</small>
            </div>
        `);
        return;
    }

    let contactsHtml = '';
    contacts.forEach(contact => {
        contactsHtml += `
            <div class="contact-item list-group-item list-group-item-action d-flex justify-content-between align-items-center" 
                 data-contact-id="${contact.id}"
                 data-contact-name="${contact.name}"
                 data-contact-email="${contact.email}">
                <div>
                    <h6 class="mb-1">${contact.name}</h6>
                    <small class="text-muted">${contact.email}</small>
                </div>
                <button class="btn btn-sm btn-outline-danger delete-contact" data-contact-id="${contact.id}">
                    <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
                        <path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
                    </svg>
                </button>
            </div>
        `;
    });

    contactsList.html(contactsHtml);

    $('.contact-item').on('click', function(e) {
        if (!$(e.target).closest('.delete-contact').length) {
            selectContact($(this).data('contact-id'));
        }
    });

    $('.delete-contact').on('click', function(e) {
        e.stopPropagation();
        const contactId = $(this).data('contact-id');
        deleteContact(contactId);
    });
}

function selectContact(contactId) {
    const contacts = getContacts();
    const contact = contacts.find(c => c.id === contactId);

    if (contact) {
        $('#selectedContact').val(`${contact.name} (${contact.email})`);
        $('#contactId').val(contact.id);

        // Resaltar contacto seleccionado en la lista
        $('.contact-item').removeClass('active');
        $(`.contact-item[data-contact-id="${contactId}"]`).addClass('active');

        // Ocultar sugerencias
        $('#contactSuggestions').addClass('d-none');
        $('#searchContact').val('');
    }
}

function deleteContact(contactId) {
    if (!confirm('¿Estás seguro de que deseas eliminar este contacto?')) {
        return;
    }

    const contacts = getContacts();
    const filteredContacts = contacts.filter(c => c.id !== contactId);
    saveContacts(filteredContacts);

    if ($('#contactId').val() === contactId) {
        $('#selectedContact').val('');
        $('#contactId').val('');
    }

    loadContacts();
    setupContactAutocomplete();
}

function setupContactAutocomplete() {
    const searchInput = $('#searchContact');
    const suggestionsDiv = $('#contactSuggestions');

    searchInput.off('input.autocomplete');

    searchInput.on('input.autocomplete', function() {
        const searchText = $(this).val().toLowerCase().trim();

        if (searchText.length === 0) {
            suggestionsDiv.addClass('d-none');
            return;
        }

        const contacts = getContacts();
        const filteredContacts = contacts.filter(contact => {
            const name = contact.name.toLowerCase();
            const email = contact.email.toLowerCase();
            return name.includes(searchText) || email.includes(searchText);
        });

        if (filteredContacts.length === 0) {
            suggestionsDiv.html(`
                <div class="list-group-item text-muted">
                    No se encontraron contactos
                </div>
            `);
            suggestionsDiv.removeClass('d-none');
            return;
        }

        let suggestionsHtml = '';
        filteredContacts.forEach(contact => {
            suggestionsHtml += `
                <div class="list-group-item list-group-item-action contact-suggestion" 
                     data-contact-id="${contact.id}"
                     data-contact-name="${contact.name}"
                     data-contact-email="${contact.email}">
                    <div class="d-flex w-100 justify-content-between">
                        <h6 class="mb-1">${contact.name}</h6>
                    </div>
                    <small class="text-muted">${contact.email}</small>
                </div>
            `;
        });

        suggestionsDiv.html(suggestionsHtml);
        suggestionsDiv.removeClass('d-none');
    });

    suggestionsDiv.off('click', '.contact-suggestion');
    suggestionsDiv.on('click', '.contact-suggestion', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const contactId = $(this).data('contact-id');
        const contactName = $(this).data('contact-name');
        const contactEmail = $(this).data('contact-email');
        
        console.log('Contacto seleccionado:', contactId, contactName, contactEmail); // Para debug
        
        if (contactId) {
            $('#selectedContact').val(`${contactName} (${contactEmail})`);
            $('#contactId').val(contactId);
            
            $('.contact-item').removeClass('active');
            $(`.contact-item[data-contact-id="${contactId}"]`).addClass('active');
            
            suggestionsDiv.addClass('d-none');
            searchInput.val('');
        }
        
        return false;
    });
}

$(document).ready(function() {
    if (!window.contactSuggestionsClickHandlerSet) {
        $(document).on('click.hideSuggestions', function(e) {
            if (!$(e.target).closest('#searchContact, #contactSuggestions').length) {
                $('#contactSuggestions').addClass('d-none');
            }
        });
        window.contactSuggestionsClickHandlerSet = true;
    }
});

function getContactById(contactId) {
    const contacts = getContacts();
    return contacts.find(c => c.id === contactId);
}
