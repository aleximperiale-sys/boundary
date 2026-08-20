public without sharing class RiskyAction {
    @InvocableMethod
    public static void updateContacts(List<Id> contactIds) {
        List<Contact> contacts = [SELECT Id, Email FROM Contact WHERE Id IN :contactIds];
        update contacts;
    }
}
